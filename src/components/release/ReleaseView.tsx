import Link from "next/link";
import { toEmbed, youtubeCoverCandidates, type Embed } from "@/lib/embed";
import { coverFor, type ReleaseData } from "@/lib/release";
import { CoverArt } from "./CoverArt";

/** The cover to show: the user's cover, else the YouTube thumbnail if there's a video. */
export const releaseCover = (data: ReleaseData) => coverFor(data.coverUrl, data.mediaUrl);

function Player({ embed, title }: { embed: Embed; title: string }) {
  const common = {
    src: embed.src,
    title: `${title}: ${embed.kind === "youtube" ? "video" : "audio"} player`,
    loading: "lazy" as const,
    // YouTube's embed refuses to play without a referrer.
    referrerPolicy: "strict-origin-when-cross-origin" as const,
    allow: "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture",
    className: "w-full rounded-xl border-0",
  };
  if (embed.kind === "youtube") {
    return (
      <div className="aspect-video overflow-hidden rounded-xl bg-black shadow-2xl">
        <iframe {...common} className="h-full w-full" allowFullScreen />
      </div>
    );
  }
  return <iframe {...common} height={embed.height} />;
}

const sectionTitle = "mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400";

export function ReleaseView({ data }: { data: ReleaseData }) {
  const embed = toEmbed(data.mediaUrl);
  const cover = releaseCover(data); // for the blurred backdrop
  // Sharp cover art: the user's image, else bar-free YouTube thumbnails.
  const coverSources = data.coverUrl ? [data.coverUrl] : embed?.kind === "youtube" ? youtubeCoverCandidates(embed.videoId) : [];
  const byline = [data.type, data.artist && `by ${data.artist}`].filter(Boolean).join(" ");

  return (
    <div className="relative isolate min-h-dvh overflow-hidden">
      {/* Blurred cover as a full-page backdrop */}
      {cover && (
        <div aria-hidden className="absolute inset-0 -z-10">
          {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary user hosts */}
          <img src={cover} alt="" className="h-full w-full scale-110 object-cover opacity-30 blur-3xl" />
        </div>
      )}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-zinc-950/40 via-zinc-950/85 to-zinc-950" />

      <main className="mx-auto max-w-3xl animate-fade-up px-5 pb-16 pt-12 sm:pt-20">
        <header className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-end sm:text-left">
          <CoverArt sources={coverSources} title={data.title} className="aspect-square w-48 shrink-0 rounded-2xl shadow-2xl shadow-black/60 sm:w-56" />
          <div className="min-w-0">
            {byline && <p className="text-sm font-medium uppercase tracking-[0.2em] text-amber-300">{byline}</p>}
            <h1 className="mt-2 break-words font-display text-4xl leading-tight text-white sm:text-6xl">{data.title}</h1>
          </div>
        </header>

        {embed ? (
          <section className="mt-10" aria-label="Player">
            <Player embed={embed} title={data.title} />
          </section>
        ) : data.mediaUrl ? (
          <div className="mt-10">
            <a
              href={data.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex rounded-full bg-amber-400 px-6 py-3 font-semibold text-black transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              ▶ Watch / listen
            </a>
          </div>
        ) : null}

        {data.links.length > 0 && (
          <nav aria-label="Listen and follow" className="mt-8 grid gap-3 sm:grid-cols-2">
            {data.links.map((link, i) => (
              <a
                key={i}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-5 py-4 font-medium text-zinc-100 backdrop-blur transition-colors hover:border-amber-400/50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                {link.label}
                <span aria-hidden className="text-zinc-400">
                  ↗
                </span>
              </a>
            ))}
          </nav>
        )}

        {data.description && (
          <section className="mt-12">
            <h2 className={sectionTitle}>About</h2>
            <p className="whitespace-pre-wrap break-words leading-relaxed text-zinc-200">{data.description}</p>
          </section>
        )}

        {data.credits && (
          <section className="mt-10">
            <h2 className={sectionTitle}>Credits</h2>
            <p className="whitespace-pre-wrap break-words leading-relaxed text-zinc-300">{data.credits}</p>
          </section>
        )}

        {data.hashtags.length > 0 && (
          <ul className="mt-10 flex flex-wrap gap-2" aria-label="Hashtags">
            {data.hashtags.map((tag, i) => (
              <li key={i} className="rounded-full bg-white/5 px-3 py-1 text-sm text-zinc-300">
                {tag}
              </li>
            ))}
          </ul>
        )}

        <footer className="mt-16 border-t border-white/10 pt-6 text-center text-sm text-zinc-400">
          Made with{" "}
          <Link href="/" className="text-zinc-300 underline-offset-4 hover:underline">
            Release Kit
          </Link>
        </footer>
      </main>
    </div>
  );
}

export function BrokenReleaseLink({ missing }: { missing: boolean }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 text-center">
      <p className="text-5xl" aria-hidden>
        🎬
      </p>
      <h1 className="mt-4 font-display text-4xl text-white">
        {missing ? "No release to show" : "This release link looks broken"}
      </h1>
      <p className="mt-3 text-zinc-400">
        {missing
          ? "Release pages are opened from a shared link. Ask the artist for theirs, or make your own."
          : "It may have been cut off when it was copied or shared. Ask the sender for the full link."}
      </p>
      <Link
        href="/"
        className="mt-8 rounded-lg bg-amber-400 px-5 py-2.5 font-semibold text-black transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
      >
        Create your own release kit
      </Link>
    </main>
  );
}
