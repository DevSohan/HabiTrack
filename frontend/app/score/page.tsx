"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button, KIND as BUTTON_KIND } from "baseui/button";
import { ANCHOR, Drawer } from "baseui/drawer";
import MapErrorBoundary from "@/components/MapErrorBoundary";
import { ScoreFeatureRequest, Address, FeatureResponse, ScoreResponse } from "@/types";
import { calculateScore } from "@/lib/scoreApi";
import { fetchFeatures } from "@/lib/fetchFeatures";

const ScoreSidebar = dynamic(() => import("@/components/Score/ScoreSidebar"), { ssr: false });
const ScoreMap = dynamic(() => import("@/components/Score/ScoreMap"), { ssr: false });

const DEFAULT_ADDRESS: Address = {
  street: "Am Beckerkamp",
  house_number: "14",
  zip_code: "21031",
  city: "Hamburg",
};

export default function ScorePage() {
  const [address, setAddress] = useState<Address>(DEFAULT_ADDRESS);
  const [selectedFeatures, setSelectedFeatures] = useState<ScoreFeatureRequest[]>([]);
  const [result, setResult] = useState<ScoreResponse | null>(null);
  const [responses, setResponses] = useState<FeatureResponse[]>([]);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const scoreMutation = useMutation({
    mutationFn: async () => {
      const [scoreResult, featureResponses] = await Promise.all([
        calculateScore(address, selectedFeatures),
        Promise.all(
          selectedFeatures.map((feature) =>
            fetchFeatures(feature.name, address, feature.search_radius),
          ),
        ),
      ]);

      return { scoreResult, featureResponses };
    },
    onSuccess: ({ scoreResult, featureResponses }) => {
      setResult(scoreResult);
      setResponses(featureResponses);
    },
  });

  return (
    <main className="min-h-[calc(100vh-73px)] md:h-[calc(100vh-73px)]">
      <div className="flex min-h-[calc(100vh-73px)] flex-col-reverse md:h-[calc(100vh-73px)] md:flex-row">
        <div className="relative flex-1">
          <MapErrorBoundary mapLabel="Score map">
            <ScoreMap
              result={result}
              responses={responses}
              isLoading={scoreMutation.isPending}
            />
          </MapErrorBoundary>
          <div className="absolute bottom-4 right-4 z-[520] md:hidden">
            <Button kind={BUTTON_KIND.secondary} onClick={() => setIsMobileSidebarOpen(true)}>
              Score
            </Button>
          </div>
        </div>

        <ScoreSidebar
          address={address}
          onAddressChange={setAddress}
          selectedFeatures={selectedFeatures}
          onSelectedFeaturesChange={setSelectedFeatures}
          result={result}
          isLoading={scoreMutation.isPending}
          onCalculate={() => scoreMutation.mutate()}
          className="hidden md:block"
        />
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
        <ScoreSidebar
          address={address}
          onAddressChange={setAddress}
          selectedFeatures={selectedFeatures}
          onSelectedFeaturesChange={setSelectedFeatures}
          result={result}
          isLoading={scoreMutation.isPending}
          onCalculate={() => {
            scoreMutation.mutate();
            setIsMobileSidebarOpen(false);
          }}
          className="border-b-0 border-l-0 md:hidden"
        />
      </Drawer>
    </main>
  );
}
