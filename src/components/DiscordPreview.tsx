import type { DiscordEmbed } from "@/lib/discord-shared";

/** A close visual copy of how the webhook message will look in Discord. */
export function DiscordPreview({ embed }: { embed: DiscordEmbed }) {
  const time = new Date(embed.timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return (
    <div className="rounded-lg bg-[#313338] p-4 font-sans text-[15px] text-[#dbdee1]" aria-label="Discord message preview">
      <div className="flex gap-3">
        <div aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500 text-sm font-bold text-black">
          RK
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-white">Release Kit</span>
            <span className="rounded bg-[#5865f2] px-1 text-[10px] font-semibold leading-4 text-white">APP</span>
            <span className="text-xs text-[#949ba4]">Today at {time}</span>
          </p>

          <div
            className="mt-1 grid max-w-[520px] grid-cols-[1fr_auto] gap-x-4 rounded border-l-4 bg-[#2b2d31] p-3 pr-4"
            style={{ borderLeftColor: `#${embed.color.toString(16).padStart(6, "0")}` }}
          >
            <div className="min-w-0 space-y-2">
              <p className={`break-words font-semibold ${embed.url ? "text-[#00a8fc]" : "text-white"}`}>{embed.title}</p>
              <p className="whitespace-pre-wrap break-words text-sm">{embed.description}</p>
              {embed.fields?.map((field) => (
                <div key={field.name}>
                  <p className="text-sm font-semibold text-white">{field.name}</p>
                  <p className="break-words text-sm">{field.value}</p>
                </div>
              ))}
              <p className="text-xs text-[#949ba4]">
                {embed.footer.text} • Today at {time}
              </p>
            </div>
            {embed.thumbnail && (
              // eslint-disable-next-line @next/next/no-img-element -- arbitrary user hosts
              <img src={embed.thumbnail.url} alt="" className="h-20 w-20 rounded object-cover" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
