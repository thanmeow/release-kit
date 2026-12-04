import { numbered } from "./format";
import type { FormValues, ReleaseKit } from "./schemas";

type ExportData = { input: FormValues; kit: ReleaseKit; demo: boolean };

// Fenced so line breaks (credits, links) survive when the Markdown is rendered.
const block = (text: string) => "```text\n" + text + "\n```";

export function kitToMarkdown({ input, kit, demo }: ExportData): string {
  const settings = [
    `- **Topic:** ${input.topic.replace(/\s+/g, " ")}`,
    `- **Type:** ${input.type}`,
    input.genre && `- **Genre:** ${input.genre}`,
    `- **Tone:** ${input.tone}`,
    `- **Language:** ${input.language}`,
    input.artist && `- **Artist / director:** ${input.artist}`,
    input.audience && `- **Audience:** ${input.audience}`,
    demo && "- _Generated in demo mode (sample data)_",
  ].filter(Boolean);

  return [
    `# Release kit: ${kit.youtubeTitles[0] ?? input.topic}`,
    "",
    ...settings,
    "",
    "## YouTube titles",
    numbered(kit.youtubeTitles),
    "",
    "## Description",
    block(kit.description),
    "",
    "## Hashtags",
    kit.hashtags.join(" "),
    "",
    "## Tags",
    kit.tags.join(", "),
    "",
    "## YouTube Shorts",
    `**Title:** ${kit.shorts.title}`,
    "",
    block(kit.shorts.caption),
    "",
    "## Instagram Reels caption",
    block(kit.reelsCaption),
    "",
    "## Thumbnail text",
    numbered(kit.thumbnailText),
    "",
    "## Announcement",
    block(kit.announcement),
    "",
  ].join("\n");
}

export function kitToJson({ input, kit, demo }: ExportData): string {
  return JSON.stringify({ app: "Release Kit", exportedAt: new Date().toISOString(), demo, input, kit }, null, 2);
}

/** e.g. "release-kit-last-train-home-2026-12-04.md" */
export function exportFilename(topic: string, extension: "md" | "json"): string {
  const slug =
    topic
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "export";
  const date = new Date().toISOString().slice(0, 10);
  return `release-kit-${slug}-${date}.${extension}`;
}

/** Trigger a browser download of a text file. */
export function downloadFile(filename: string, content: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${mimeType};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoke later so the download has time to start in every browser.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
