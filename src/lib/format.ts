import { SECTIONS, type ReleaseKit, type Section } from "./schemas";

// Plain-text versions of each section, used by the copy buttons,
// "Copy all", and as the "avoid" text when regenerating a section.

export const SECTION_LABELS: Record<Section, string> = {
  youtubeTitles: "YouTube titles",
  description: "Description",
  hashtags: "Hashtags",
  tags: "Tags",
  shorts: "YouTube Shorts",
  reelsCaption: "Instagram Reels caption",
  thumbnailText: "Thumbnail text",
  announcement: "Announcement",
};

export const numbered = (items: string[]) => items.map((t, i) => `${i + 1}. ${t}`).join("\n");

export function sectionToText(kit: ReleaseKit, section: Section): string {
  switch (section) {
    case "youtubeTitles":
      return numbered(kit.youtubeTitles);
    case "thumbnailText":
      return numbered(kit.thumbnailText);
    case "hashtags":
      return kit.hashtags.join(" ");
    case "tags":
      return kit.tags.join(", ");
    case "shorts":
      return `Title: ${kit.shorts.title}\nCaption: ${kit.shorts.caption}`;
    case "description":
    case "reelsCaption":
    case "announcement":
      return kit[section];
  }
}

export function kitToText(kit: ReleaseKit): string {
  return SECTIONS.map((s) => `${SECTION_LABELS[s].toUpperCase()}\n${sectionToText(kit, s)}`).join("\n\n");
}
