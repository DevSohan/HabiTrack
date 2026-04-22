"use client";

import { LabelSmall } from "baseui/typography";
import { FEATURE_COLORS } from "@/lib/featureColors";
import { FEATURE_LABELS } from "@/lib/featureOptions";
import { FeatureType } from "@/types";

export default function MapLegend({ activeFeatures }: { activeFeatures: FeatureType[] }) {
  if (activeFeatures.length === 0) return null;

  return (
    <div className="pointer-events-none absolute bottom-4 left-4 z-[500] max-w-64">
      <div className="rounded-2xl border border-black/5 bg-white/92 p-4 shadow-lg backdrop-blur">
        <div className="space-y-3">
          <LabelSmall>Active Layers</LabelSmall>
          <div className="space-y-2">
            {activeFeatures.map((feature) => (
              <div key={feature} className="flex items-center gap-2 text-sm text-slate-800">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: FEATURE_COLORS[feature] }}
                />
                <span>{FEATURE_LABELS[feature]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
