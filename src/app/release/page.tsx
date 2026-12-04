import type { Metadata } from "next";
import { cache, Suspense } from "react";
import { BrokenReleaseLink, releaseCover, ReleaseView } from "@/components/release/ReleaseView";
import { decodeRelease } from "@/lib/release";

// /release?d=<lz-string compressed JSON>
// The whole release lives in the URL, so the page needs no database.

type SearchParams = PageProps<"/release">["searchParams"];

// Decode once per request, shared by generateMetadata and the page.
// cache() matches on arguments, so it is keyed by the encoded string.
const decodeCached = cache((encoded: string | undefined) => decodeRelease(encoded));

async function getRelease(searchParams: SearchParams) {
  const d = (await searchParams).d;
  const encoded = typeof d === "string" ? d : undefined;
  return { data: decodeCached(encoded), missing: !encoded };
}

const oneLine = (text: string, max: number) => {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
};

// Open Graph / Twitter tags, so the link previews nicely in Discord, WhatsApp, X, etc.
export async function generateMetadata({ searchParams }: PageProps<"/release">): Promise<Metadata> {
  const { data } = await getRelease(searchParams);
  if (!data) {
    return { title: "Release not found · Release Kit", robots: { index: false } };
  }

  const title = data.artist ? `${data.title} – ${data.artist}` : data.title;
  const description = oneLine(
    data.description || [data.type, data.artist && `by ${data.artist}`].filter(Boolean).join(" ") || "Out now.",
    200,
  );
  const cover = releaseCover(data);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      siteName: "Release Kit",
      images: cover ? [{ url: cover, alt: `${data.title} cover art` }] : undefined,
    },
    twitter: {
      card: cover ? "summary_large_image" : "summary",
      title,
      description,
      images: cover ? [cover] : undefined,
    },
  };
}

async function ReleaseContent({ searchParams }: { searchParams: SearchParams }) {
  const { data, missing } = await getRelease(searchParams);
  return data ? <ReleaseView data={data} /> : <BrokenReleaseLink missing={missing} />;
}

export default function ReleasePage({ searchParams }: PageProps<"/release">) {
  // With Cache Components, reading searchParams (request-time data) must happen inside <Suspense>.
  return (
    <Suspense fallback={<div className="min-h-dvh animate-pulse bg-zinc-950" aria-label="Loading release" />}>
      <ReleaseContent searchParams={searchParams} />
    </Suspense>
  );
}
