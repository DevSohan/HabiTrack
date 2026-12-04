"use client";

import { useMemo, useState } from "react";
import { Button } from "baseui/button";
import { Slider } from "baseui/slider";
import { LabelSmall, ParagraphSmall } from "baseui/typography";
import { FEATURE_LABELS, FEATURE_OPTIONS } from "@/lib/featureOptions";
import { FeatureType, PropertyScoreResult, ScoreFeatureRequest, SuggestionsResponse } from "@/types";
import PropertyCard from "@/components/Suggestions/PropertyCard";

interface SuggestionsSidebarProps {
  selectedFeatures: ScoreFeatureRequest[];
  onSelectedFeaturesChange: (features: ScoreFeatureRequest[]) => void;
  result: SuggestionsResponse | null;
  isLoading: boolean;
  focusedPropertyId: string | null;
  onFocusProperty: (property: PropertyScoreResult) => void;
  onFindProperties: () => void;
  className?: string;
}

export default function SuggestionsSidebar({
  selectedFeatures,
  onSelectedFeaturesChange,
  result,
  isLoading,
  focusedPropertyId,
  onFocusProperty,
  onFindProperties,
  className,
}: SuggestionsSidebarProps) {
  const [pendingFeature, setPendingFeature] = useState<FeatureType>("hospitals");

  const selectedNames = useMemo(
    () => new Set(selectedFeatures.map((feature) => feature.name)),
    [selectedFeatures],
  );

  const addFeature = () => {
    if (selectedFeatures.length >= 3 || selectedNames.has(pendingFeature)) {
      return;
    }

    onSelectedFeaturesChange([
      ...selectedFeatures,
      {
        name: pendingFeature,
        search_radius: 800,
      },
    ]);
  };

  const removeFeature = (name: FeatureType) => {
    onSelectedFeaturesChange(selectedFeatures.filter((feature) => feature.name !== name));
  };

  const updateRadius = (name: FeatureType, nextRadius: number) => {
    onSelectedFeaturesChange(
      selectedFeatures.map((feature) =>
        feature.name === name ? { ...feature, search_radius: nextRadius } : feature,
      ),
    );
  };

  return (
    <aside
      className={[
        "w-full border-b border-black/5 bg-white/85 p-5 backdrop-blur md:h-[calc(100vh-73px)] md:w-[28rem] md:overflow-y-auto md:border-b-0 md:border-l",
        className ?? "",
      ].join(" ")}
    >
      <div className="space-y-6">
        <section>
          <LabelSmall>Features</LabelSmall>
          <ParagraphSmall className="mt-1 text-slate-600">
            Rank dummy properties against up to three selected feature types.
          </ParagraphSmall>
          <div className="mt-3 flex gap-3">
            <select
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800"
              value={pendingFeature}
              onChange={(event) => setPendingFeature(event.target.value as FeatureType)}
            >
              {FEATURE_OPTIONS.map((option) => (
                <option key={option.id} value={option.id} disabled={selectedNames.has(option.id)}>
                  {option.label}
                </option>
              ))}
            </select>
            <Button
              onClick={addFeature}
              disabled={selectedFeatures.length >= 3 || selectedNames.has(pendingFeature)}
            >
              Add
            </Button>
          </div>

          <div className="mt-4 space-y-3">
            {selectedFeatures.length === 0 ? (
              <ParagraphSmall className="text-slate-500">
                Add at least one feature to search for properties.
              </ParagraphSmall>
            ) : null}

            {selectedFeatures.map((feature) => (
              <div key={feature.name} className="rounded-[1.5rem] border border-black/5 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-slate-900">
                    {FEATURE_LABELS[feature.name]}
                  </div>
                  <button
                    type="button"
                    className="text-sm text-slate-500 transition hover:text-slate-900"
                    onClick={() => removeFeature(feature.name)}
                  >
                    Remove
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Radius</span>
                  <span>{feature.search_radius} m</span>
                </div>
                <div className="mt-4 px-1">
                  <Slider
                    min={100}
                    max={2000}
                    step={100}
                    value={[feature.search_radius]}
                    onChange={({ value }) => {
                      const next = Array.isArray(value) ? value[0] : feature.search_radius;
                      if (typeof next === "number") {
                        updateRadius(feature.name, next);
                      }
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <Button
            onClick={onFindProperties}
            isLoading={isLoading}
            disabled={selectedFeatures.length === 0}
          >
            Find Properties
          </Button>
        </section>

        {result ? (
          <section className="space-y-5">
            <div>
              <LabelSmall>{`Recommended (${result.recommended.length})`}</LabelSmall>
              <div className="mt-3 space-y-3">
                {result.recommended.length === 0 ? (
                  <ParagraphSmall className="text-slate-500">
                    No recommended properties matched the current feature set.
                  </ParagraphSmall>
                ) : (
                  result.recommended.map((property) => (
                    <PropertyCard
                      key={property.gml_id}
                      property={property}
                      active={focusedPropertyId === property.gml_id}
                      onClick={() => onFocusProperty(property)}
                    />
                  ))
                )}
              </div>
            </div>

            {selectedFeatures.length >= 2 ? (
              <div>
                <LabelSmall>{`Optional (${result.optional.length})`}</LabelSmall>
                <div className="mt-3 space-y-3">
                  {result.optional.length === 0 ? (
                    <ParagraphSmall className="text-slate-500">
                      No optional properties matched the current feature set.
                    </ParagraphSmall>
                  ) : (
                    result.optional.map((property) => (
                      <PropertyCard
                        key={property.gml_id}
                        property={property}
                        active={focusedPropertyId === property.gml_id}
                        onClick={() => onFocusProperty(property)}
                      />
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
    </aside>
  );
}
