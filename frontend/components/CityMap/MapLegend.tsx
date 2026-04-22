"use client";

export default function CityMapLegend({
  buckets,
}: {
  buckets: Array<{ range: string; color: string }>;
}) {
  if (buckets.length === 0) return null;

  return (
    <div className="pointer-events-none absolute bottom-4 right-4 z-[500] rounded-2xl border border-black/5 bg-white/92 px-4 py-3 shadow-lg backdrop-blur">
      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Legend
        </div>
        {buckets.map((bucket) => (
          <div key={bucket.range} className="flex items-center gap-2 text-xs text-slate-700">
            <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: bucket.color }} />
            <span>{bucket.range}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
