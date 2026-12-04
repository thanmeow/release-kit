import { z } from "zod";

// ---- Form options (shared by the form UI and the API validation) ----

export const RELEASE_TYPES = ["Song", "Short film", "Music video", "Trailer"] as const;
export const TONES = ["Cinematic", "Emotional", "Hype", "Dark", "Playful", "Minimal"] as const;
export const LANGUAGES = ["English", "Hindi", "Telugu", "Hinglish"] as const;
export const GENRE_SUGGESTIONS = [
  "Lo-fi",
  "Indie pop",
  "Hip-hop",
  "Synthwave",
  "Folk",
  "Classical fusion",
  "EDM",
  "Sci-fi",
  "Thriller",
  "Romance",
  "Drama",
  "Documentary",
];

// Sections of the kit, in display order. Also used for single-section regeneration.
export const SECTIONS = [
  "youtubeTitles",
  "description",
  "hashtags",
  "tags",
  "shorts",
  "reelsCaption",
  "thumbnailText",
  "announcement",
] as const;
export type Section = (typeof SECTIONS)[number];

// ---- Request body for POST /api/generate ----

const optionalText = (max: number) =>
  z.string().trim().max(max, `Must be ${max} characters or fewer`).optional();

export const GenerateInputSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(3, "Please describe your topic or idea (at least 3 characters)")
    .max(2000, "Topic must be 2000 characters or fewer"),
  type: z.enum(RELEASE_TYPES),
  genre: z.string().trim().max(60, "Genre must be 60 characters or fewer").default(""),
  tone: z.enum(TONES),
  language: z.enum(LANGUAGES),
  artist: optionalText(100),
  credits: optionalText(1000),
  audience: optionalText(200),
  // Regenerate only this section instead of the whole kit.
  section: z.enum(SECTIONS).optional(),
  // The current text of that section, so the AI writes something different.
  avoid: z.string().max(5000).optional(),
});
export type GenerateInput = z.infer<typeof GenerateInputSchema>;

// The form's values (what gets saved in history): the input without API-only fields.
export const FormValuesSchema = GenerateInputSchema.omit({ section: true, avoid: true });
export type FormValues = z.infer<typeof FormValuesSchema>;

// ---- The release kit ----

// Strict version: what a fresh AI generation must satisfy.
export const ReleaseKitSchema = z.object({
  youtubeTitles: z
    .array(z.string().min(1))
    .length(5)
    .describe(
      "Exactly 5 YouTube title options with varied angles, ideally under 60 characters. Title Case, except at most one stylised lowercase option when the genre suits it",
    ),
  description: z.string().min(1),
  hashtags: z
    .array(z.string().min(1))
    .min(10)
    .max(15)
    .describe("10 to 15 hashtags, each starting with #"),
  tags: z
    .array(z.string().min(1))
    .min(5)
    .max(30)
    .describe("SEO keywords for the YouTube tags field, without #"),
  shorts: z.object({
    title: z.string().min(1).describe("YouTube Shorts title, short and punchy"),
    caption: z.string().min(1).describe("YouTube Shorts caption"),
  }),
  reelsCaption: z.string().min(1).describe("Instagram Reels caption with line breaks and a few emojis"),
  thumbnailText: z
    .array(z.string().min(1))
    .length(4)
    .describe("Exactly 4 thumbnail text options, max ~4 words each"),
  announcement: z
    .string()
    .min(1)
    .describe("Short Discord/social announcement message, 2-4 sentences"),
});
export type ReleaseKit = z.infer<typeof ReleaseKitSchema>;

// Loose version: same shape, no counts. Used for user edits and saved history,
// because a user is allowed to delete a hashtag or blank out a caption.
export const KitShapeSchema = z.object({
  youtubeTitles: z.array(z.string()),
  description: z.string(),
  hashtags: z.array(z.string()),
  tags: z.array(z.string()),
  shorts: z.object({ title: z.string(), caption: z.string() }),
  reelsCaption: z.string(),
  thumbnailText: z.array(z.string()),
  announcement: z.string(),
});

// ---- API responses ----

// `model` is the Gemini model that actually answered (null in demo mode).
export type GenerateResponse = { kit: ReleaseKit; demo: boolean; model: string | null };
// For a section request. The client validates `value` with KitShapeSchema.shape[section].
export type RegenerateResponse = { section: Section; value: unknown; demo: boolean; model: string | null };
// Error body. `retryable` is set when Gemini was overloaded or timed out.
export type ApiErrorBody = { error: string; retryable?: boolean };
