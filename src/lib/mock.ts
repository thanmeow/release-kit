import { finalizeKit, LOWERCASE_FRIENDLY_GENRE, toTitleCase, type ModelKit } from "./kit";
import type { GenerateInput, ReleaseKit, Section } from "./schemas";

// Demo mode: realistic sample output built from the user's own input, so the
// app is fully usable without a Gemini API key. `variant` rotates through
// alternative wordings so "Regenerate" visibly changes things in demo mode too.
// It goes through the same finalizeKit() step as real AI output.

/** Take `count` items from `pool`, starting at a variant-dependent offset. */
const pick = <T,>(pool: T[], variant: number, count: number): T[] =>
  Array.from({ length: Math.min(count, pool.length) }, (_, i) => pool[(variant + i) % pool.length]);

export function mockModelKit(input: GenerateInput, variant = 0): ModelKit {
  const name = shortName(input.topic);
  const artist = input.artist?.trim();
  const genre = input.genre || "Cinematic";
  const kind = input.type.toLowerCase();
  const tone = input.tone.toLowerCase();
  const by = artist ? ` by ${artist}` : "";
  const slug = name.split(" ").map(capitalize).join("").replace(/[^\p{L}\p{N}]/gu, ""); // #MissingTheLastLocal
  const isFilm = input.type === "Short film" || input.type === "Trailer";
  const role = isFilm ? "Director" : "Artist";
  const softGenre = LOWERCASE_FRIENDLY_GENRE.test(genre);

  const titlePool = [
    `${name} | Official ${input.type}`,
    artist ? `${artist} – ${name} (${genre} ${input.type})` : `${name} (${genre} ${input.type})`,
    `You Have Never ${isFilm ? "Seen" : "Heard"} a ${input.type} Like "${name}"`,
    `${name}: ${capitalize(withArticle(input.tone))} ${genre} Story`,
    `${name} | ${input.tone} ${genre} ${input.type} Made With AI${by} – Full Release`,
    `What If ${name} Was Real?`,
    `${name} – Watch Till the End`,
  ];
  const youtubeTitles = pick(titlePool, variant, softGenre ? 4 : 5);
  if (softGenre) youtubeTitles.push(`${name.toLowerCase()} (${genre.toLowerCase()} version)`);

  return {
    youtubeTitles,
    descriptionParts: {
      hook: pick(
        [
          `${name}: ${withArticle(tone)} ${genre.toLowerCase()} ${kind} you'll want to replay.`,
          `Some ${isFilm ? "stories" : "songs"} stay with you long after they end. This is one of them.`,
          `Turn the lights down, press play, and let "${name}" take over.`,
        ],
        variant,
        1,
      )[0],
      about: `${capitalize(input.topic)}${input.audience ? `\n\nMade for ${input.audience}.` : ""}`,
      credits: [
        `${role}: ${artist ?? `[${role} name]`}`,
        "Producer: [Producer name]",
        isFilm ? "Cinematography: [Name]" : "Mixing & mastering: [Name]",
        "Visuals: [Visual artist name]",
      ].join("\n"),
      callToAction: pick(
        [
          "If this moved you, like, subscribe and share it with someone who needs it today.",
          "Tell us in the comments what this made you feel, and subscribe for the next release.",
          "Turn on notifications so you never miss a drop, and share this with a friend.",
        ],
        variant,
        1,
      )[0],
    },
    hashtags: pick(
      [
        `#${slug}`,
        `#${genre.replace(/\s+/g, "")}`,
        `#${input.type.replace(/\s+/g, "")}`,
        "#AIMusic",
        "#AIFilm",
        "#NewRelease",
        "#IndieArtist",
        "#Cinematic",
        "#MusicVideo",
        "#Shorts",
        "#Trending",
        "#Creators",
      ],
      variant,
      12,
    ),
    tags: pick(
      [
        name.toLowerCase(),
        ...(artist ? [artist.toLowerCase()] : []),
        `${genre.toLowerCase()} ${kind}`,
        `ai ${kind}`,
        "new release",
        "official video",
        `${tone} music`,
        "ai generated film",
        "indie studio",
      ],
      variant,
      9,
    ),
    shorts: {
      title: pick([`${name} in 30 Seconds 🎬`, `Wait for the Drop… ${name}`, `The Moment Everyone Replays`], variant, 1)[0],
      caption: pick(
        [
          `The full ${kind} is live now on the channel. ${input.tone} vibes only. #Shorts`,
          `30 seconds of "${name}". The full version is one tap away. #Shorts`,
        ],
        variant,
        1,
      )[0],
    },
    reelsCaption: pick(
      [
        `${name} ✨\n\n${capitalize(withArticle(tone))} ${genre.toLowerCase()} ${kind}${by}.\nFull version: link in bio 🔗\n\n#${slug} #NewRelease #AIMusic`,
        `POV: you found your new favourite ${kind} 🎧\n\n"${name}" is out now${by}.\nSave this for later 📌\n\n#${slug} #Reels #NewMusic`,
      ],
      variant,
      1,
    )[0],
    thumbnailText: pick(
      ["IT'S HERE", name.split(" ").slice(0, 3).join(" ").toUpperCase(), "WATCH TILL END", "NEW DROP", "DON'T SKIP", "FINALLY OUT", "PRESS PLAY"],
      variant,
      4,
    ),
    announcement: pick(
      [
        `🎬 New ${kind} out now: "${name}"${by}! ${capitalize(withArticle(tone))} ${genre.toLowerCase()} release we've poured everything into. Watch it, share it, and tell us what you feel.`,
        `It's live! "${name}"${by} just dropped. Grab your headphones, hit play, and let us know your favourite moment 🎧`,
        `🚨 Release day: "${name}" is finally here${by}. Give it a watch and share it with someone who'd love it.`,
      ],
      variant,
      1,
    )[0],
  };
}

export function mockKit(input: GenerateInput, variant = 0): ReleaseKit {
  return finalizeKit(mockModelKit(input, variant), input);
}

/** A fresh value for one section, for "Regenerate" in demo mode. */
export function mockSection(input: GenerateInput, section: Section) {
  const variant = 1 + Math.floor(Math.random() * 1000);
  return mockKit(input, variant)[section];
}

const withArticle = (word: string) => (/^[aeiou]/i.test(word) ? `an ${word}` : `a ${word}`);
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Turn a long topic into a short, title-cased name (first few words).
// Skips a leading "a ... song about" style phrase so "a lo-fi song about rain" becomes "Rain".
function shortName(topic: string): string {
  const core = topic.replace(/^.{0,40}?\b(about|on|called|named|titled)\s+/i, "");
  const words = core.replace(/[^\p{L}\p{N}\s'-]/gu, "").trim().split(/\s+/).slice(0, 4);
  return toTitleCase(words.join(" ").toLowerCase()) || "Untitled";
}
