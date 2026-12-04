function Bar({ className = "" }: { className?: string }) {
  return <div className={`h-3 motion-safe:animate-pulse rounded bg-white/10 ${className}`} />;
}

function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-zinc-900/60 p-5">
      <Bar className="w-32" />
      {Array.from({ length: lines }, (_, i) => (
        <Bar key={i} className={i % 2 ? "w-4/5" : "w-full"} />
      ))}
    </div>
  );
}

export function ResultsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Generating your release kit">
      <span className="sr-only">Generating…</span>
      <CardSkeleton lines={5} />
      <CardSkeleton lines={6} />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
