// The data behind a shareable release page. There is no database: the data is
// JSON, compressed with lz-string and put in the page URL (/release?d=...).
// Anyone can craft a URL, so decoded data is always validated with zod, and
// every URL must be http(s) (blocks javascript: and data: links).
import LZString from "lz-string";
import { z } from "zod";
import { toEmbed, youtubeThumbnail } from "./embed";
import type { FormValues, ReleaseKit } from "./schemas";

const httpUrl = z.url({ protocol: /^https?$/, error: "Enter a full link starting with https://" }).max(2000);
const optionalUrl = z.union([z.literal(""), httpUrl]).optional();

export const MAX_LINKS = 5;

export const ReleaseLinkSchema = z.object({
  label: z.string().trim().min(1, "Add a label").max(40),
  url: httpUrl,
});

export const ReleaseDataSchema = z.object({
  v: z.literal(1), // format version, so old links keep working if the format changes
  title: z.string().trim().min(1, "Add a title").max(150),
  artist: z.string().trim().max(100).optional(),
  type: z.string().max(30).optional(),
  description: z.string().trim().max(2000).optional(),
  credits: z.string().trim().max(1000).optional(),
  coverUrl: optionalUrl,
  mediaUrl: optionalUrl,
  links: z.array(ReleaseLinkSchema).max(MAX_LINKS).default([]),
  hashtags: z.array(z.string().max(60)).max(15).default([]),
});
export type ReleaseData = z.infer<typeof ReleaseDataSchema>;

export function encodeRelease(data: ReleaseData): string {
  return LZString.compressToEncodedURIComponent(JSON.stringify(data));
}

/** Returns the release data, or null if the link is missing, truncated or tampered with. */
export function decodeRelease(encoded: string | undefined | null): ReleaseData | null {
  if (!encoded) return null;
  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const result = ReleaseDataSchema.safeParse(JSON.parse(json));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** The cover to show: the given cover image, else the YouTube thumbnail if the media is a YouTube video. */
export function coverFor(coverUrl?: string, mediaUrl?: string): string | undefined {
  if (coverUrl?.trim()) return coverUrl.trim();
  const embed = toEmbed(mediaUrl);
  return embed?.kind === "youtube" ? youtubeThumbnail(embed.videoId) : undefined;
}

export const releasePath = (data: ReleaseData) => `/release?d=${encodeRelease(data)}`;

// Links longer than this may be cut off by some chat apps and link shorteners.
export const LONG_LINK_WARNING = 2000;

// ---- Prefilling the release form from a generated kit ----

/** Text of one "▶ HEADING" section of the assembled description. */
function descriptionSection(description: string, heading: string): string {
  const match = description.match(new RegExp(`▶ ${heading}\\n([\\s\\S]*?)(?=\\n\\n▶ |$)`));
  return match?.[1]?.trim() ?? "";
}

// Lines like "Producer: [Producer name]" look broken on a public page.
const withoutPlaceholders = (text: string) =>
  text
    .split("\n")
    .filter((line) => !/\[[^\]]+\]/.test(line))
    .join("\n")
    .trim();

/** A short page description: the hook + "about" part of the YouTube description. */
export function releaseBlurb(description: string): string {
  const hook = description.split("\n\n▶ ")[0]?.trim() ?? "";
  const about = descriptionSection(description, "ABOUT");
  const text = about ? `${hook}\n\n${about}` : description;
  return withoutPlaceholders(text).slice(0, 2000);
}

/** Editable form state for the release page (saved in history, so it is a zod schema too). */
export const ReleaseDraftSchema = z.object({
  title: z.string(),
  description: z.string(),
  credits: z.string(),
  coverUrl: z.string(),
  mediaUrl: z.string(),
  links: z.array(z.object({ label: z.string(), url: z.string() })).max(MAX_LINKS),
});
export type ReleaseDraft = z.infer<typeof ReleaseDraftSchema>;

export function draftFromKit(kit: ReleaseKit, input: FormValues): ReleaseDraft {
  const credits = input.credits?.trim() || descriptionSection(kit.description, "CREDITS");
  return {
    title: kit.youtubeTitles[0] ?? input.topic.slice(0, 150),
    description: releaseBlurb(kit.description),
    credits: withoutPlaceholders(credits),
    coverUrl: "",
    mediaUrl: "",
    links: [],
  };
}

export function releaseDataFromDraft(draft: ReleaseDraft, kit: ReleaseKit, input: FormValues): unknown {
  // Returned as unknown: the caller validates it with ReleaseDataSchema.
  const clean = (s: string) => s.trim() || undefined;
  return {
    v: 1,
    title: draft.title.trim(),
    artist: clean(input.artist ?? ""),
    type: input.type,
    description: clean(draft.description),
    credits: clean(draft.credits),
    coverUrl: clean(draft.coverUrl),
    mediaUrl: clean(draft.mediaUrl),
    links: draft.links
      .map((l) => ({ label: l.label.trim(), url: l.url.trim() }))
      .filter((l) => l.label || l.url),
    hashtags: kit.hashtags.slice(0, 15),
  };
}

/** Guess a button label from a link's host, e.g. open.spotify.com -> "Spotify". */
export function guessLinkLabel(rawUrl: string): string {
  let host: string;
  try {
    host = new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
  const known: [RegExp, string][] = [
    [/spotify\.com$/, "Spotify"],
    [/music\.apple\.com$/, "Apple Music"],
    [/music\.youtube\.com$/, "YouTube Music"],
    [/(youtube\.com|youtu\.be)$/, "YouTube"],
    [/instagram\.com$/, "Instagram"],
    [/soundcloud\.com$/, "SoundCloud"],
    [/(twitter|x)\.com$/, "X"],
    [/tiktok\.com$/, "TikTok"],
    [/bandcamp\.com$/, "Bandcamp"],
    [/jiosaavn\.com$/, "JioSaavn"],
    [/gaana\.com$/, "Gaana"],
    [/amazon\.[a-z.]+$/, "Amazon Music"],
  ];
  return known.find(([re]) => re.test(host))?.[1] ?? "Website";
}
