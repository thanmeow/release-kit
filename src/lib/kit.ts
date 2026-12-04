// Turns the raw AI output into the final release kit.
// The AI returns the description in parts; this code assembles them so the
// section layout, blank lines and user-provided credits are guaranteed.
import { z } from "zod";
import { ReleaseKitSchema, type GenerateInput, type ReleaseKit, type Section } from "./schemas";

export const DescriptionPartsSchema = z.object({
  hook: z.string().min(1).describe("One punchy opening line, shown in search previews"),
  about: z
    .string()
    .min(1)
    .describe("2-4 sentences about the project. Separate paragraphs with a blank line"),
  credits: z
    .string()
    .min(1)
    .describe("Credits, one per line as 'Role: Name'. Use [placeholders] like [Producer name] for unknown names"),
  callToAction: z.string().min(1).describe("Closing call to action: like, subscribe, share, comment"),
});
export type DescriptionParts = z.infer<typeof DescriptionPartsSchema>;

// What the AI is asked to return: the kit, with the description split into parts.
export const ModelKitSchema = ReleaseKitSchema.omit({ description: true }).extend({
  descriptionParts: DescriptionPartsSchema,
});
export type ModelKit = z.infer<typeof ModelKitSchema>;

/** Schema for regenerating a single section, e.g. { hashtags: [...] }. */
export function sectionModelSchema(section: Section) {
  const key = section === "description" ? "descriptionParts" : section;
  return z.object({ [key]: ModelKitSchema.shape[key] });
}

const LINK_PLACEHOLDERS = [
  "Spotify: [Spotify link]",
  "Apple Music: [Apple Music link]",
  "Instagram: [Instagram link]",
  "Subscribe: [Channel link]",
].join("\n");

// Models sometimes return a literal backslash-n instead of a real line break.
const clean = (text: string) => text.replace(/\\n/g, "\n").replace(/\r\n/g, "\n").trim();

const creditRole = (input: GenerateInput) =>
  input.type === "Short film" || input.type === "Trailer" ? "Director" : "Artist";

function buildCredits(aiCredits: string, input: GenerateInput): string {
  const credits = input.credits?.trim();
  const artist = input.artist?.trim();
  if (!credits) return clean(aiCredits); // AI was told to use the artist name + placeholders
  // Use the user's credits verbatim; add the artist line if it isn't already in there.
  const needsArtist = artist && !credits.toLowerCase().includes(artist.toLowerCase());
  return needsArtist ? `${creditRole(input)}: ${artist}\n${credits}` : credits;
}

export function assembleDescription(parts: DescriptionParts, input: GenerateInput): string {
  return [
    clean(parts.hook),
    "",
    "▶ ABOUT",
    clean(parts.about),
    "",
    "▶ CREDITS",
    buildCredits(parts.credits, input),
    "",
    "▶ LINKS",
    LINK_PLACEHOLDERS,
    "",
    clean(parts.callToAction),
  ].join("\n");
}

/** Genres where one stylised all-lowercase title fits the aesthetic. */
export const LOWERCASE_FRIENDLY_GENRE = /lo-?fi|ambient|bedroom|indie|chill/i;

const SMALL_WORDS = new Set(["a", "an", "the", "and", "or", "but", "of", "in", "on", "at", "to", "for", "by", "with", "vs"]);

export function toTitleCase(title: string): string {
  const words = title.split(" ");
  return words
    .map((word, i) => {
      // Small words stay lowercase, except at the start or after ":", "|", "-" or "–".
      const startsPhrase = i === 0 || /[:|–-]$/.test(words[i - 1]);
      if (!startsPhrase && SMALL_WORDS.has(word)) return word;
      if (/^[#@]/.test(word) || word !== word.toLowerCase()) return word; // keep hashtags and existing caps
      return word.replace(/^(\P{L}*)(\p{Ll})/u, (_, lead: string, ch: string) => lead + ch.toUpperCase());
    })
    .join(" ");
}

// A title is "all lowercase" if it has Latin-style cased letters and none are uppercase.
// (Hindi/Telugu scripts have no case, so they are never touched.)
const isAllLowercase = (t: string) => t === t.toLowerCase() && t !== t.toUpperCase();

/**
 * Safety net for the prompt rule, because models often drift into sentence case:
 * keep at most one stylised all-lowercase title (only for genres like lo-fi), and Title Case the rest.
 * toTitleCase only capitalises lowercase words, so existing caps (MUMBAI, Lo-Fi) are kept.
 */
export function fixTitleCase(titles: string[], genre: string): string[] {
  // How many stylised lowercase titles are still allowed: one for lo-fi-like genres, none otherwise.
  let lowercaseAllowed = LOWERCASE_FRIENDLY_GENRE.test(genre) ? 1 : 0;
  return titles.map((t) => {
    if (isAllLowercase(t) && lowercaseAllowed > 0) {
      lowercaseAllowed--;
      return t;
    }
    return toTitleCase(t);
  });
}

/**
 * Models occasionally return junk like "#Lofi Hip Hop feels wrong so use #LofiHipHop".
 * Keep only real hashtags (# + letters/numbers/_), drop duplicates, max 15.
 */
export function cleanHashtags(hashtags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entry of hashtags) {
    for (const match of entry.matchAll(/#[\p{L}\p{M}\p{N}_-]+/gu)) {
      const tag = match[0].replace(/-/g, ""); // hashtags can't contain "-": #Lo-fi -> #Lofi
      if (tag.length > 1 && !seen.has(tag.toLowerCase())) {
        seen.add(tag.toLowerCase());
        result.push(tag);
      }
    }
  }
  return result.slice(0, 15);
}

export function finalizeKit(raw: ModelKit, input: GenerateInput): ReleaseKit {
  return {
    youtubeTitles: fixTitleCase(raw.youtubeTitles, input.genre),
    description: assembleDescription(raw.descriptionParts, input),
    hashtags: cleanHashtags(raw.hashtags),
    tags: raw.tags,
    shorts: { title: clean(raw.shorts.title), caption: clean(raw.shorts.caption) },
    reelsCaption: clean(raw.reelsCaption),
    thumbnailText: raw.thumbnailText,
    announcement: clean(raw.announcement),
  };
}

/** Same as finalizeKit, for one section returned by sectionModelSchema. */
export function finalizeSection(section: Section, raw: Record<string, unknown>, input: GenerateInput) {
  if (section === "description") {
    return assembleDescription(raw.descriptionParts as DescriptionParts, input);
  }
  if (section === "youtubeTitles") return fixTitleCase(raw.youtubeTitles as string[], input.genre);
  if (section === "hashtags") return cleanHashtags(raw.hashtags as string[]);
  const value = raw[section];
  return typeof value === "string" ? clean(value) : value;
}
