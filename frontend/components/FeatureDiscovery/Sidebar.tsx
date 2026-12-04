"use client";

import { useEffect, useState } from "react";
import { Block } from "baseui/block";
import { Button } from "baseui/button";
import { Checkbox } from "baseui/checkbox";
import { Input } from "baseui/input";
import Skeleton from "baseui/skeleton/skeleton";
import { LabelSmall, ParagraphSmall } from "baseui/typography";
import { Slider } from "baseui/slider";
import { useDebounce } from "@/hooks/useDebounce";
import { Address, FeatureType, RecommendationResponse } from "@/types";
import { FEATURE_OPTIONS, FEATURE_LABELS } from "@/lib/featureOptions";

interface SidebarProps {
  address: Address;
  onAddressChange: (address: Address) => void;
  selectedFeatures: FeatureType[];
  onSelectedFeaturesChange: (features: FeatureType[]) => void;
  radius: number;
  onRadiusChange: (radius: number) => void;
  resultCounts: Partial<Record<FeatureType, number>>;
  isLoading: boolean;
  recommendation: RecommendationResponse | null;
  isRecommendationLoading: boolean;
  onCalculateRecommendation: () => void;
  className?: string;
}

export default function Sidebar({
  address,
  onAddressChange,
  selectedFeatures,
  onSelectedFeaturesChange,
  radius,
  onRadiusChange,
  resultCounts,
  isLoading,
  recommendation,
  isRecommendationLoading,
  onCalculateRecommendation,
  className,
}: SidebarProps) {
  const [localAddress, setLocalAddress] = useState<Address>(address);
  const debouncedStreet = useDebounce(localAddress.street.trim(), 500);
  const debouncedZip = useDebounce(localAddress.zip_code.trim(), 500);

  useEffect(() => {
    setLocalAddress(address);
  }, [address]);

  useEffect(() => {
    const nextAddress = {
      ...address,
      street: debouncedStreet,
      house_number: localAddress.house_number,
      zip_code: debouncedZip,
      city: "Hamburg",
    };

    if (
      nextAddress.street === address.street &&
      nextAddress.house_number === address.house_number &&
      nextAddress.zip_code === address.zip_code &&
      address.city === "Hamburg"
    ) {
      return;
    }

    onAddressChange(nextAddress);
  }, [address, debouncedStreet, debouncedZip, localAddress.house_number, onAddressChange]);

  const updateField =
    (field: keyof Address) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = { ...localAddress, [field]: event.target.value };
      if (field === "city") next.city = "Hamburg";
      setLocalAddress(next);
    };

  const toggleFeature = (feature: FeatureType) => {
    if (selectedFeatures.includes(feature)) {
      onSelectedFeaturesChange(selectedFeatures.filter((item) => item !== feature));
      return;
    }

    onSelectedFeaturesChange([...selectedFeatures, feature]);
  };

  return (
    <aside
      className={[
        "w-full border-b border-black/5 bg-white/80 backdrop-blur md:h-[calc(100vh-73px)] md:w-80 md:shrink-0 md:overflow-y-auto md:border-b-0 md:border-r",
        className ?? "",
      ].join(" ")}
    >
      <Block className="space-y-6 p-5">
        <Block>
          <LabelSmall>Address</LabelSmall>
          <ParagraphSmall className="mt-1 text-slate-600">
            Search around a Hamburg address and overlay multiple feature layers on the map.
          </ParagraphSmall>
          <div className="mt-3 space-y-3">
            <Input
              value={localAddress.street}
              onChange={updateField("street")}
              placeholder="Street"
              clearOnEscape
            />
            <Input
              value={localAddress.house_number}
              onChange={updateField("house_number")}
              placeholder="House Number"
              clearOnEscape
            />
            <Input
              value={localAddress.zip_code}
              onChange={updateField("zip_code")}
              placeholder="ZIP Code"
              clearOnEscape
            />
            <Input value="Hamburg" disabled />
            <ParagraphSmall className="text-slate-500">
              Street and ZIP update automatically after 500ms.
            </ParagraphSmall>
          </div>
        </Block>

        <Block>
          <LabelSmall>Feature Selection</LabelSmall>
          <div className="mt-3 space-y-2">
            {FEATURE_OPTIONS.map((feature) => (
              <Checkbox
                key={feature.id}
                checked={selectedFeatures.includes(feature.id)}
                onChange={() => toggleFeature(feature.id)}
              >
                {feature.label}
              </Checkbox>
            ))}
          </div>
        </Block>

        <Block>
          <div className="flex items-center justify-between">
            <LabelSmall>Search Radius</LabelSmall>
            <span className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700">
              {radius} m
            </span>
          </div>
          <div className="mt-5 px-1">
            <Slider
              min={100}
              max={5000}
              step={100}
              value={[radius]}
              onChange={({ value }) => onRadiusChange(Array.isArray(value) ? value[0] ?? radius : radius)}
            />
          </div>
        </Block>

        <Block>
          <LabelSmall>Results Summary</LabelSmall>
          <div className="mt-3 space-y-2">
            {selectedFeatures.length === 0 && (
              <ParagraphSmall className="text-slate-500">
                Select at least one feature type to run the search.
              </ParagraphSmall>
            )}
            {isLoading
              ? selectedFeatures.map((feature) => (
                  <div
                    key={feature}
                    className="rounded-xl border border-black/5 bg-slate-50 px-3 py-3"
                  >
                    <Skeleton
                      animation
                      rows={1}
                      height="20px"
                      width="100%"
                      overrides={{
                        Row: {
                          style: {
                            borderRadius: "9999px",
                          },
                        },
                      }}
                    />
                  </div>
                ))
              : selectedFeatures.map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center justify-between rounded-xl border border-black/5 bg-slate-50 px-3 py-2"
                  >
                    <span className="text-sm font-medium text-slate-800">
                      {FEATURE_LABELS[feature]}
                    </span>
                    <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white">
                      {resultCounts[feature] ?? 0}
                    </span>
                  </div>
                ))}
          </div>
        </Block>

        <Block>
          <div className="flex items-center justify-between gap-3">
            <div>
              <LabelSmall>Recommendation Score</LabelSmall>
              <ParagraphSmall className="mt-1 text-slate-600">
                Calculate an equal-weight recommendation score from the selected features.
              </ParagraphSmall>
            </div>
          </div>
          <div className="mt-3">
            <Button
              onClick={onCalculateRecommendation}
              isLoading={isRecommendationLoading}
              disabled={selectedFeatures.length === 0}
            >
              Calculate Recommendation
            </Button>
          </div>

          {recommendation ? (
            <div className="mt-4 rounded-[1.5rem] border border-black/5 bg-slate-50 p-4">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Total Score
              </div>
              <div className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
                {recommendation.total_score} / 100
              </div>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-emerald-500"
                  style={{
                    width: `${Math.max(0, Math.min(100, recommendation.total_score))}%`,
                  }}
                />
              </div>

              <div className="mt-4 space-y-3">
                {recommendation.breakdown.map((item) => (
                  <div
                    key={item.feature}
                    className="rounded-2xl border border-black/5 bg-white px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-medium text-slate-900">
                        {FEATURE_LABELS[item.feature]}
                      </div>
                      <div className="text-sm font-semibold text-slate-900">
                        {Math.round(item.raw_score * 100)}%
                      </div>
                    </div>
                    <ParagraphSmall className="mt-1 text-slate-500">
                      {item.count} nearby · weighted {item.weighted_score.toFixed(2)}
                    </ParagraphSmall>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </Block>
      </Block>
    </aside>
  );
}
