// Converts a YouTube / Spotify / SoundCloud link into an embeddable player URL.
// Returns null for anything else (the page then shows a plain link instead).

export type Embed =
  | { kind: "youtube"; src: string; videoId: string }
  | { kind: "spotify"; src: string; height: number }
  | { kind: "soundcloud"; src: string; height: number };

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** Accepts "90", "90s", "1m30s", "1h2m3s". Returns seconds, or 0. */
function parseStart(value: string | null): number {
  if (!value) return 0;
  if (/^\d+$/.test(value)) return Number(value);
  const match = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!match) return 0;
  const [, h = "0", m = "0", s = "0"] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

/**
 * Finds the 11-character video id in any common YouTube URL:
 * youtube.com/watch?v=ID, youtu.be/ID, youtube.com/shorts/ID, /embed/ID, /live/ID, /v/ID,
 * plus m.youtube.com, music.youtube.com and youtube-nocookie.com.
 */
export function youtubeVideoId(url: URL): string | null {
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") {
    id = url.pathname.split("/")[1] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [first, second] = url.pathname.split("/").filter(Boolean);
    if (first === "watch") id = url.searchParams.get("v");
    else if (["shorts", "embed", "live", "v"].includes(first ?? "")) id = second ?? null;
  }
  return id && YOUTUBE_ID.test(id) ? id : null;
}

export function toEmbed(rawUrl: string | undefined): Embed | null {
  if (!rawUrl) return null;
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const videoId = youtubeVideoId(url);
  if (videoId) {
    const start = parseStart(url.searchParams.get("t") ?? url.searchParams.get("start"));
    // youtube-nocookie: no tracking cookies until the visitor presses play.
    const src = `https://www.youtube-nocookie.com/embed/${videoId}${start ? `?start=${start}` : ""}`;
    return { kind: "youtube", src, videoId };
  }

  // open.spotify.com/(intl-xx/)track|album|playlist|episode|show|artist/ID
  if (url.hostname === "open.spotify.com") {
    const match = url.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/);
    if (match) {
      const [, type, id] = match;
      const compact = type === "track" || type === "episode";
      return { kind: "spotify", src: `https://open.spotify.com/embed/${type}/${id}`, height: compact ? 152 : 352 };
    }
    return null;
  }

  if (url.hostname === "soundcloud.com" || url.hostname === "www.soundcloud.com" || url.hostname === "on.soundcloud.com") {
    const isSet = url.pathname.includes("/sets/");
    const src = `https://w.soundcloud.com/player/?url=${encodeURIComponent(url.href)}&color=%23f59e0b&visual=${isSet}`;
    return { kind: "soundcloud", src, height: isSet ? 450 : 166 };
  }

  return null;
}

/** YouTube thumbnail that always exists (4:3 with letterbox bars). Used for link previews. */
export const youtubeThumbnail = (videoId: string) => `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

/** Bar-free 16:9 thumbnails for on-page cover art, best first (maxres isn't available for every video). */
export const youtubeCoverCandidates = (videoId: string) => [
  `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
  `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
];
