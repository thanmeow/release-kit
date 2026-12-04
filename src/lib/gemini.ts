// Server-only: this file reads GEMINI_API_KEY and must never be imported by client components.
import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { finalizeKit, finalizeSection, ModelKitSchema, sectionModelSchema } from "./kit";
import type { GenerateInput, ReleaseKit, Section } from "./schemas";

// Current fast, stable, free-tier model (checked against the Gemini models docs, Dec 2026).
// Override with GEMINI_MODEL in .env.local.
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export class MissingKeyError extends Error {}
export class QuotaError extends Error {}
export class InvalidResponseError extends Error {}

/** A Gemini failure with a user-facing message and the HTTP status our API should return. */
export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly httpStatus: 502 | 503 | 504,
  ) {
    super(message);
  }

  /** Overloaded or timed out: worth trying another model, or again later. */
  get retryable() {
    return this.httpStatus === 503 || this.httpStatus === 504;
  }
}

// Turn an SDK/network error into a specific, safe message.
// Only status codes and the model name are used; the key and raw error text are never exposed.
function toFriendlyError(err: unknown, model: string): Error {
  if (err instanceof ApiError) {
    switch (err.status) {
      case 429:
        return new QuotaError("Rate limit or quota exceeded");
      case 404:
        return new UpstreamError(
          model === DEFAULT_MODEL
            ? `Gemini model "${model}" was not found for this API key. Set GEMINI_MODEL in .env.local to a model your key can use.`
            : `Gemini model "${model}" was not found. Check GEMINI_MODEL / GEMINI_FALLBACK_MODELS in .env.local, or remove GEMINI_MODEL to use the default (${DEFAULT_MODEL}).`,
          502,
        );
      case 401:
      case 403:
        return new UpstreamError(
          "Gemini rejected the API key. Check GEMINI_API_KEY and that the Generative Language API is enabled for it.",
          502,
        );
      case 400:
        return new UpstreamError(
          `Gemini rejected the request for model "${model}". The model may not support structured JSON output, or the key may be invalid.`,
          502,
        );
      case 500:
      case 503:
      case 504:
        return new UpstreamError(
          `Gemini model "${model}" is overloaded or temporarily unavailable. Please try again in a minute.`,
          503,
        );
      default:
        return new UpstreamError(`Gemini returned an unexpected error (HTTP ${err.status}). Please try again.`, 502);
    }
  }
  const name = err instanceof Error ? err.name : "";
  if (name === "AbortError" || name === "TimeoutError") {
    return new UpstreamError("Gemini took too long to respond. Please try again.", 504);
  }
  return new UpstreamError("Could not reach Gemini. Check your internet connection and try again.", 502);
}

// Gemini's responseJsonSchema supports a subset of JSON Schema, so "$schema" is dropped.
// The JSON Schema is generated from the zod schema, so the AI contract and the
// validation can never drift apart.
function toGeminiSchema(schema: z.ZodType): Record<string, unknown> {
  const { $schema, ...rest } = z.toJSONSchema(schema) as Record<string, unknown>;
  void $schema;
  return rest;
}
const fullKitJsonSchema = toGeminiSchema(ModelKitSchema);

const SECTION_NAMES: Record<Section, string> = {
  youtubeTitles: "YouTube titles",
  description: "description",
  hashtags: "hashtags",
  tags: "YouTube tags",
  shorts: "YouTube Shorts title and caption",
  reelsCaption: "Instagram Reels caption",
  thumbnailText: "thumbnail text",
  announcement: "announcement",
};

export function buildPrompt(input: GenerateInput): string {
  const languageRule =
    input.language === "Hinglish"
      ? "Write in Hinglish: conversational Hindi mixed with English, written in Latin (Roman) script only."
      : input.language === "English"
        ? "Write in English."
        : `Write in ${input.language} using its native script. Hashtags and YouTube tags may mix ${input.language} and English for reach.`;

  const creditsRule = input.credits
    ? "- descriptionParts.credits: repeat the credits given above exactly."
    : input.artist
      ? `- descriptionParts.credits: one 'Role: Name' per line. Use "${input.artist}" for the artist/director line and [placeholders] like [Producer name] for every other name.`
      : "- descriptionParts.credits: one 'Role: Name' per line, all names as [placeholders] like [Artist name] and [Producer name].";

  return [
    "You are a release strategist for an AI film & music studio.",
    "Create a complete YouTube + social media release kit for the following project.",
    "",
    `Project type: ${input.type}`,
    `Topic / idea: ${input.topic}`,
    input.genre ? `Genre: ${input.genre}` : "",
    `Tone: ${input.tone}`,
    input.artist ? `Artist / director: ${input.artist}` : "",
    input.credits ? `Credits:\n${input.credits}` : "",
    input.audience ? `Target audience: ${input.audience}` : "",
    "",
    "Rules:",
    `- ${languageRule}`,
    `- Match the ${input.tone.toLowerCase()} tone in every section.`,
    "- YouTube titles: 5 distinct options with varied angles (e.g. 'Artist – Title', an emotional hook, a scene or setting, a question, keyword-led). Aim for under 60 characters, never over 100. No clickbait lies.",
    "- Title capitalisation: use Title Case, capitalising every main word, e.g. 'Missing the Last Train in the Mumbai Rain' (not 'Missing the last train in the Mumbai rain'). At most ONE title may be stylised all-lowercase, and only if the genre suits it (lo-fi, ambient, bedroom pop, indie). Never make all titles lowercase. (Title Case does not apply to Hindi or Telugu script.)",
    "- The description is assembled by code from descriptionParts, which adds section headings and a links section. So do NOT write headings, links or URLs inside the parts.",
    "- descriptionParts.hook: one punchy line. descriptionParts.about: 2-4 sentences; separate paragraphs with a blank line. descriptionParts.callToAction: one or two lines asking viewers to like, subscribe, share or comment.",
    creditsRule,
    input.artist ? `- Mention "${input.artist}" by name where it fits (titles, about, announcement).` : "- Never invent artist, director or crew names.",
    "- Hashtags: 10-15, each starting with #, no spaces inside a hashtag.",
    "- Tags: SEO keywords for the YouTube tags field, no # symbol.",
    "- Thumbnail text: 4 options, max 4 words each, high impact.",
    "- Announcement: a short message suitable for Discord or social media.",
    "- Never invent real URLs. Use placeholders in square brackets.",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

function buildSectionPrompt(input: GenerateInput, section: Section, avoid?: string): string {
  return [
    buildPrompt(input),
    "",
    `Only generate the ${SECTION_NAMES[section]} section this time.`,
    avoid
      ? `The current version is below. Write a clearly different, fresh alternative (new angles and wording):\n"""\n${avoid}\n"""`
      : "",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

/**
 * The models to try, in order: GEMINI_MODEL (or the default), then the fallbacks.
 * Fallback defaults: stable, free-tier models on v1beta (checked against Google's
 * models docs and tested with the release-kit schema, Dec 2026). Override with
 * GEMINI_FALLBACK_MODELS="model-a,model-b", or set it to "none" to disable.
 */
export const DEFAULT_FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.1-flash-lite"];

function modelChain(): string[] {
  const primary = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const raw = process.env.GEMINI_FALLBACK_MODELS?.trim();
  const fallbacks =
    raw === undefined || raw === ""
      ? DEFAULT_FALLBACK_MODELS
      : raw.toLowerCase() === "none"
        ? []
        : raw.split(",").map((m) => m.trim()).filter(Boolean);
  return [...new Set([primary, ...fallbacks])]; // no duplicates
}

// Time limits. A model attempt is cut off after ATTEMPT_TIMEOUT_MS. A fallback is
// only started if a full attempt still fits in TOTAL_BUDGET_MS, which keeps the
// whole request under the route's maxDuration (120s).
const ATTEMPT_TIMEOUT_MS = 25_000;
const TOTAL_BUDGET_MS = 105_000;

/** One model, one call. Returns the parsed (not yet validated) JSON. */
async function callModel(
  apiKey: string,
  model: string,
  prompt: string,
  responseJsonSchema: Record<string, unknown>,
  attempts: number,
): Promise<unknown> {
  const ai = new GoogleGenAI({
    apiKey,
    // @google/genai 3.x defaults to the "v1" API, but the Gemini API docs, the
    // "-latest" model aliases (e.g. gemini-flash-latest) and preview models live
    // on "v1beta". Pinning it means any model name from the docs works.
    apiVersion: "v1beta",
    httpOptions: {
      timeout: ATTEMPT_TIMEOUT_MS, // per attempt, so a stuck request can't hang the route
      // Retries for "model overloaded"-type errors only. 429 is not retried: it is
      // usually a quota limit, and retrying just burns more quota.
      retryOptions: { attempts, initialDelay: 1, maxDelay: 2, httpStatusCodes: [500, 503, 504] },
    },
  });

  let text: string | undefined;
  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseJsonSchema,
        temperature: 0.9,
      },
    });
    text = response.text;
  } catch (err) {
    throw toFriendlyError(err, model);
  }

  if (!text) throw new InvalidResponseError("Empty response from Gemini");
  try {
    return JSON.parse(text);
  } catch {
    throw new InvalidResponseError("Gemini did not return valid JSON");
  }
}

/**
 * Calls Gemini with structured JSON output, falling back to the next model when
 * one is overloaded or times out. Any other error (bad key, unknown model,
 * quota) is thrown straight away, because another model would fail the same way.
 */
async function callGemini(
  prompt: string,
  responseJsonSchema: Record<string, unknown>,
): Promise<{ json: unknown; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new MissingKeyError("GEMINI_API_KEY is not set");

  const models = modelChain();
  const started = Date.now();
  let lastError: UpstreamError | undefined;

  for (const [i, model] of models.entries()) {
    if (i > 0 && Date.now() - started + ATTEMPT_TIMEOUT_MS > TOTAL_BUDGET_MS) break; // out of time
    try {
      // The primary model gets one retry; fallbacks get a single attempt, because
      // moving on to the next model is faster than waiting on a busy one.
      const json = await callModel(apiKey, model, prompt, responseJsonSchema, i === 0 ? 2 : 1);
      return { json, model };
    } catch (err) {
      if (err instanceof UpstreamError && err.retryable) {
        lastError = err;
        continue; // overloaded or timed out: try the next model
      }
      throw err;
    }
  }

  throw new UpstreamError(
    models.length > 1
      ? `Gemini is overloaded right now (tried ${models.join(", ")}). Please try again in a minute.`
      : (lastError?.message ?? "Gemini is overloaded right now. Please try again in a minute."),
    lastError?.httpStatus === 504 ? 504 : 503,
  );
}

export async function generateKit(input: GenerateInput): Promise<{ kit: ReleaseKit; model: string }> {
  const { json, model } = await callGemini(buildPrompt(input), fullKitJsonSchema);
  const parsed = ModelKitSchema.safeParse(json);
  if (!parsed.success) {
    throw new InvalidResponseError("Gemini's response did not match the expected format");
  }
  return { kit: finalizeKit(parsed.data, input), model };
}

/** Regenerates one section. Returns the new value for kit[section] and the model used. */
export async function generateSection(input: GenerateInput, section: Section, avoid?: string) {
  const schema = sectionModelSchema(section);
  const { json, model } = await callGemini(buildSectionPrompt(input, section, avoid), toGeminiSchema(schema));
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new InvalidResponseError("Gemini's response did not match the expected format");
  }
  return { value: finalizeSection(section, parsed.data, input), model };
}
