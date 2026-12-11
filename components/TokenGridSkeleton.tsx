export function TokenGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-7">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-lg border border-border/70 bg-card p-4 space-y-5 sm:p-6 lg:p-7"
        >
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="calm-shimmer h-5 w-32 rounded-md" />
              <div className="calm-shimmer h-4 w-44 rounded-md" />
            </div>
            <div className="calm-shimmer h-6 w-20 rounded-full" />
          </div>
          <div className="calm-shimmer h-16 w-full rounded-md" />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="calm-shimmer h-28 rounded-md" />
            <div className="calm-shimmer h-28 rounded-md" />
            <div className="calm-shimmer h-28 rounded-md" />
          </div>
          <div className="calm-shimmer h-12 rounded-md" />
          <div className="calm-shimmer h-2 w-full rounded-full" />
        </div>
      ))}
    </div>
  );
}
