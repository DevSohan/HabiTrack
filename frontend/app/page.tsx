"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button, KIND as BUTTON_KIND } from "baseui/button";
import { ANCHOR, Drawer } from "baseui/drawer";
import MapErrorBoundary from "@/components/MapErrorBoundary";
import { useMultiFeatures } from "@/hooks/useFeatures";
import { fetchRecommendation } from "@/lib/recommendationApi";
import { Address, FeatureResponse, FeatureType, RecommendationResponse } from "@/types";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });
const Sidebar = dynamic(() => import("@/components/FeatureDiscovery/Sidebar"), { ssr: false });
const MapLegend = dynamic(() => import("@/components/FeatureDiscovery/MapLegend"), { ssr: false });

const DEFAULT_ADDRESS: Address = {
  street: "Am Beckerkamp",
  house_number: "14",
  zip_code: "21031",
  city: "Hamburg",
};

export default function HomePage() {
  const [selectedFeatures, setSelectedFeatures] = useState<FeatureType[]>(["hospitals"]);
  const [address, setAddress] = useState<Address>(DEFAULT_ADDRESS);
  const [radius, setRadius] = useState(1000);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [recommendation, setRecommendation] = useState<RecommendationResponse | null>(null);
  const fallbackCenter = useMemo(() => ({ lat: 53.5488, long: 9.9873 }), []);

  const queries = useMultiFeatures(selectedFeatures, address, radius);

  const responses = useMemo(
    () =>
      queries
        .map((query) => query.data)
        .filter((response): response is FeatureResponse => Boolean(response)),
    [queries],
  );

  const resultCounts = useMemo(
    () =>
      Object.fromEntries(
        selectedFeatures.map((feature) => {
          const response = responses.find((item) =>
            item.results.some((group) => group.feature === feature),
          );
          const count =
            response?.results
              .filter((group) => group.feature === feature)
              .reduce((sum, group) => sum + group.results.length, 0) ?? 0;
          return [feature, count];
        }),
      ) as Partial<Record<FeatureType, number>>,
    [responses, selectedFeatures],
  );

  const isLoading = queries.some((query) => query.isLoading || query.isFetching);
  const recommendationMutation = useMutation({
    mutationFn: () => fetchRecommendation(address, selectedFeatures, radius),
    onSuccess: (nextRecommendation) => {
      setRecommendation(nextRecommendation);
    },
  });

  return (
    <main className="min-h-[calc(100vh-73px)] md:h-[calc(100vh-73px)]">
      <div className="flex min-h-[calc(100vh-73px)] flex-col md:h-[calc(100vh-73px)] md:flex-row">
        <Sidebar
          address={address}
          onAddressChange={setAddress}
          selectedFeatures={selectedFeatures}
          onSelectedFeaturesChange={setSelectedFeatures}
          radius={radius}
          onRadiusChange={setRadius}
          resultCounts={resultCounts}
          isLoading={isLoading}
          recommendation={recommendation}
          isRecommendationLoading={recommendationMutation.isPending}
          onCalculateRecommendation={() => recommendationMutation.mutate()}
          className="hidden md:block"
        />
        <div className="relative min-h-[60vh] flex-1">
          <MapErrorBoundary mapLabel="Feature map">
            <MapView responses={responses} fallbackCenter={fallbackCenter} isLoading={isLoading} />
          </MapErrorBoundary>
          <MapLegend activeFeatures={selectedFeatures} />
          <div className="absolute bottom-4 right-4 z-[520] md:hidden">
            <Button kind={BUTTON_KIND.secondary} onClick={() => setIsMobileSidebarOpen(true)}>
              Filters
            </Button>
          </div>
        </div>
      </div>
      <Drawer
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
        anchor={ANCHOR.bottom}
        size="auto"
        closeable
        animate
        autoFocus
        showBackdrop
        overrides={{
          DrawerContainer: {
            style: {
              maxHeight: "85vh",
            },
          },
          DrawerBody: {
            style: {
              paddingTop: "0px",
              paddingRight: "0px",
              paddingBottom: "0px",
              paddingLeft: "0px",
              borderTopLeftRadius: "24px",
              borderTopRightRadius: "24px",
              overflow: "hidden",
            },
          },
        }}
      >
        <Sidebar
          address={address}
          onAddressChange={setAddress}
          selectedFeatures={selectedFeatures}
          onSelectedFeaturesChange={setSelectedFeatures}
          radius={radius}
          onRadiusChange={setRadius}
          resultCounts={resultCounts}
          isLoading={isLoading}
          recommendation={recommendation}
          isRecommendationLoading={recommendationMutation.isPending}
          onCalculateRecommendation={() => recommendationMutation.mutate()}
          className="border-b-0 border-r-0 md:hidden"
        />
      </Drawer>
    </main>
  );
}
