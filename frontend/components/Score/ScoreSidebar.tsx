"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "baseui/button";
import { Input } from "baseui/input";
import { Slider } from "baseui/slider";
import { LabelSmall, ParagraphSmall } from "baseui/typography";
import ScoreDisplay from "@/components/Score/ScoreDisplay";
import { FEATURE_OPTIONS, FEATURE_LABELS } from "@/lib/featureOptions";
import { Address, FeatureType, ScoreFeatureRequest, ScoreResponse } from "@/types";

interface ScoreSidebarProps {
  address: Address;
  onAddressChange: (address: Address) => void;
  selectedFeatures: ScoreFeatureRequest[];
  onSelectedFeaturesChange: (features: ScoreFeatureRequest[]) => void;
  result: ScoreResponse | null;
  isLoading: boolean;
  onCalculate: () => void;
  className?: string;
}

const DEFAULT_ADDRESS: Address = {
  street: "Am Beckerkamp",
  house_number: "14",
  zip_code: "21031",
  city: "Hamburg",
};

export default function ScoreSidebar({
  address,
  onAddressChange,
  selectedFeatures,
  onSelectedFeaturesChange,
  result,
  isLoading,
  onCalculate,
  className,
}: ScoreSidebarProps) {
  const [localAddress, setLocalAddress] = useState<Address>(address);
  const [pendingFeature, setPendingFeature] = useState<FeatureType>("hospitals");

  useEffect(() => {
    setLocalAddress(address);
  }, [address]);

  const selectedNames = useMemo(
    () => new Set(selectedFeatures.map((feature) => feature.name)),
    [selectedFeatures],
  );

  const canSubmit =
    localAddress.street.trim().length > 0 &&
    localAddress.house_number.trim().length > 0 &&
    localAddress.zip_code.trim().length > 0 &&
    selectedFeatures.length > 0;

  const handleAddressChange =
    (field: keyof Address) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = { ...localAddress, [field]: event.target.value, city: "Hamburg" };
      setLocalAddress(next);
      onAddressChange(next);
    };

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
        "w-full border-b border-black/5 bg-white/85 p-5 backdrop-blur md:h-[calc(100vh-73px)] md:w-[26rem] md:overflow-y-auto md:border-b-0 md:border-l",
        className ?? "",
      ].join(" ")}
    >
      <div className="space-y-6">
        <section>
          <LabelSmall>Address</LabelSmall>
          <ParagraphSmall className="mt-1 text-slate-600">
            Score one Hamburg address against up to three selected feature types.
          </ParagraphSmall>
          <div className="mt-3 space-y-3">
            <Input
              value={localAddress.street}
              onChange={handleAddressChange("street")}
              placeholder="Street"
              clearOnEscape
            />
            <div className="grid grid-cols-[1fr_1fr] gap-3">
              <Input
                value={localAddress.house_number}
                onChange={handleAddressChange("house_number")}
                placeholder="House Number"
                clearOnEscape
              />
              <Input
                value={localAddress.zip_code}
                onChange={handleAddressChange("zip_code")}
                placeholder="ZIP Code"
                clearOnEscape
              />
            </div>
            <Input value={DEFAULT_ADDRESS.city} disabled />
          </div>
        </section>

        <section>
          <LabelSmall>Features</LabelSmall>
          <ParagraphSmall className="mt-1 text-slate-600">
            Add up to three features and tune the search radius for each one.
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
                Add at least one feature to calculate a score.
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
          <Button onClick={onCalculate} isLoading={isLoading} disabled={!canSubmit}>
            Calculate Score
          </Button>
        </section>

        {result ? <ScoreDisplay result={result} /> : null}
      </div>
    </aside>
  );
}
