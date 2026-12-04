"use client";

import { FEATURE_LABELS } from "@/lib/featureOptions";
import { PropertyScoreResult } from "@/types";

function getScoreColor(score: number) {
  if (score >= 70) return "bg-emerald-500";
  if (score >= 40) return "bg-amber-500";
  return "bg-red-500";
}

export default function PropertyCard({
  property,
  onClick,
  active,
}: {
  property: PropertyScoreResult;
  onClick: () => void;
  active: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "w-full rounded-[1.5rem] border bg-white p-4 text-left shadow-sm transition",
        active
          ? "border-emerald-500 shadow-[0_12px_30px_rgba(34,197,94,0.18)]"
          : "border-black/5 hover:border-slate-200 hover:shadow-md",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">
            {property.property_type}
          </div>
          <div className="mt-1 text-sm font-medium text-slate-900">{property.gml_id}</div>
        </div>
        <div className="rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold text-white">
          {property.integration_score} / 100
        </div>
      </div>

      <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full ${getScoreColor(property.integration_score)}`}
          style={{ width: `${Math.max(0, Math.min(100, property.integration_score))}%` }}
        />
      </div>

      <div className="mt-4 space-y-3">
        {property.feature_scores.map((feature) => (
          <div key={feature.name}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-slate-800">{FEATURE_LABELS[feature.name]}</span>
              <span className="font-semibold text-slate-900">{feature.score}</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full ${getScoreColor(feature.score)}`}
                style={{ width: `${Math.max(0, Math.min(100, feature.score))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </button>
  );
}
