import { Address, FeatureType, RecommendationResponse } from "@/types";

export async function fetchRecommendation(
  address: Address,
  features: FeatureType[],
  radius: number,
): Promise<RecommendationResponse> {
  const weight = features.length > 0 ? 1 / features.length : 0;

  const response = await fetch("/api/property/recommendation", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...address,
      weights: features.map((feature) => ({
        name: feature,
        weight,
        search_radius: radius,
      })),
    }),
  });

  if (!response.ok) {
    throw new Error(`Recommendation fetch failed: ${response.status}`);
  }

  return response.json();
}
