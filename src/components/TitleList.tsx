import { CopyButton } from "./CopyButton";

// YouTube truncates titles in search around 60 chars, and hard-limits them at 100.
export const TITLE_WARN_AT = 60;
export const TITLE_MAX = 100;

export function countClass(length: number) {
  if (length > TITLE_MAX) return "text-red-400";
  if (length > TITLE_WARN_AT) return "text-amber-400";
  return "text-zinc-400";
}

export function TitleList({ titles }: { titles: string[] }) {
  return (
    <ol className="space-y-2">
      {titles.map((title, i) => {
        const len = [...title].length; // count characters, not UTF-16 units
        return (
          <li
            key={i}
            className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 rounded-lg bg-black/30 px-3 py-2"
          >
            <span className="min-w-0 flex-1 break-words text-zinc-100">{title}</span>
            <span className="flex shrink-0 items-center gap-2">
              <span
                className={`text-xs tabular-nums ${countClass(len)}`}
                title={
                  len > TITLE_MAX
                    ? "Over YouTube's 100 character limit"
                    : len > TITLE_WARN_AT
                      ? "May be cut off in search results"
                      : undefined
                }
              >
                {len}/{TITLE_MAX}
              </span>
              <CopyButton text={title} />
            </span>
          </li>
        );
      })}
    </ol>
  );
}
