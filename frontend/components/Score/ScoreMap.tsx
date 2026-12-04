"use client";

import MapView from "@/components/MapView";
import { FeatureResponse, ScoreResponse } from "@/types";

export default function ScoreMap({
  result,
  responses,
  isLoading,
}: {
  result: ScoreResponse | null;
  responses: FeatureResponse[];
  isLoading: boolean;
}) {
  const fallbackCenter = result
    ? { lat: result.lat, long: result.long }
    : { lat: 53.5511, long: 9.9937 };

  return <MapView responses={responses} fallbackCenter={fallbackCenter} isLoading={isLoading} />;
}
