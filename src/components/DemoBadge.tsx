export function DemoBadge() {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-0.5 text-xs font-medium text-amber-300"
      title="No GEMINI_API_KEY is set, so this is sample data. Add a key to .env.local for real AI output."
    >
      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden />
      Demo mode
    </span>
  );
}
