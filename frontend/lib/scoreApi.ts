import { Address, ScoreFeatureRequest, ScoreResponse } from "@/types";

export async function calculateScore(
  address: Address,
  features: ScoreFeatureRequest[],
): Promise<ScoreResponse> {
  const response = await fetch("/api/score", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...address,
      features,
    }),
  });

  if (!response.ok) {
    throw new Error(`Score calculation failed: ${response.status}`);
  }

  return response.json();
}
