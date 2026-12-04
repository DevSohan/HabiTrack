"use client";

import { LabelSmall, ParagraphSmall } from "baseui/typography";
import { FEATURE_LABELS } from "@/lib/featureOptions";
import { ScoreResponse } from "@/types";

function getScoreColor(score: number) {
  if (score >= 70) return "bg-emerald-500";
  if (score >= 40) return "bg-amber-500";
  return "bg-red-500";
}

export default function ScoreDisplay({ result }: { result: ScoreResponse }) {
  return (
    <section className="rounded-[1.5rem] border border-black/5 bg-slate-50 p-4">
      <LabelSmall>Integration Score</LabelSmall>
      <div className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
        {result.integration_score} / 100
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full ${getScoreColor(result.integration_score)}`}
          style={{ width: `${Math.max(0, Math.min(100, result.integration_score))}%` }}
        />
      </div>

      <div className="mt-5 space-y-3">
        {result.feature_scores.map((feature) => (
          <div key={feature.name} className="rounded-2xl border border-black/5 bg-white px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-medium text-slate-900">{FEATURE_LABELS[feature.name]}</div>
              <div className="text-sm font-semibold text-slate-900">{feature.score}</div>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full ${getScoreColor(feature.score)}`}
                style={{ width: `${Math.max(0, Math.min(100, feature.score))}%` }}
              />
            </div>
            <ParagraphSmall className="mt-2 text-slate-500">
              {feature.nearby_count} nearby
              {feature.nearest_distance_m !== null
                ? ` · nearest ${Math.round(feature.nearest_distance_m)} m`
                : " · no nearby match"}
            </ParagraphSmall>
          </div>
        ))}
      </div>
    </section>
  );
}
