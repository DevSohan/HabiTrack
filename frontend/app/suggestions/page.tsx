"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button, KIND as BUTTON_KIND } from "baseui/button";
import { ANCHOR, Drawer } from "baseui/drawer";
import MapErrorBoundary from "@/components/MapErrorBoundary";
import { fetchSuggestions } from "@/lib/suggestionsApi";
import { PropertyScoreResult, ScoreFeatureRequest, SuggestionsResponse } from "@/types";

const SuggestionsSidebar = dynamic(
  () => import("@/components/Suggestions/SuggestionsSidebar"),
  { ssr: false },
);
const SuggestionsMap = dynamic(
  () => import("@/components/Suggestions/SuggestionsMap"),
  { ssr: false },
);

export default function SuggestionsPage() {
  const [selectedFeatures, setSelectedFeatures] = useState<ScoreFeatureRequest[]>([]);
  const [result, setResult] = useState<SuggestionsResponse | null>(null);
  const [focusedProperty, setFocusedProperty] = useState<PropertyScoreResult | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const suggestionsMutation = useMutation({
    mutationFn: () => fetchSuggestions(selectedFeatures),
    onSuccess: (nextResult) => {
      setResult(nextResult);
      const firstProperty = nextResult.recommended[0] ?? nextResult.optional[0] ?? null;
      setFocusedProperty(firstProperty);
    },
  });

  return (
    <main className="min-h-[calc(100vh-73px)] md:h-[calc(100vh-73px)]">
      <div className="flex min-h-[calc(100vh-73px)] flex-col-reverse md:h-[calc(100vh-73px)] md:flex-row">
        <div className="relative flex-1">
          <MapErrorBoundary mapLabel="Suggestions map">
            <SuggestionsMap
              result={result}
              focusedProperty={focusedProperty}
              onFocusProperty={setFocusedProperty}
            />
          </MapErrorBoundary>
          <div className="absolute bottom-4 right-4 z-[520] md:hidden">
            <Button kind={BUTTON_KIND.secondary} onClick={() => setIsMobileSidebarOpen(true)}>
              Suggestions
            </Button>
          </div>
        </div>

        <SuggestionsSidebar
          selectedFeatures={selectedFeatures}
          onSelectedFeaturesChange={setSelectedFeatures}
          result={result}
          isLoading={suggestionsMutation.isPending}
          focusedPropertyId={focusedProperty?.gml_id ?? null}
          onFocusProperty={setFocusedProperty}
          onFindProperties={() => suggestionsMutation.mutate()}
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
        <SuggestionsSidebar
          selectedFeatures={selectedFeatures}
          onSelectedFeaturesChange={setSelectedFeatures}
          result={result}
          isLoading={suggestionsMutation.isPending}
          focusedPropertyId={focusedProperty?.gml_id ?? null}
          onFocusProperty={(property) => {
            setFocusedProperty(property);
            setIsMobileSidebarOpen(false);
          }}
          onFindProperties={() => {
            suggestionsMutation.mutate();
            setIsMobileSidebarOpen(false);
          }}
          className="border-b-0 border-l-0 md:hidden"
        />
      </Drawer>
    </main>
  );
}
