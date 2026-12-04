import { ScoreFeatureRequest, SuggestionsResponse } from "@/types";

export async function fetchSuggestions(
  features: ScoreFeatureRequest[],
): Promise<SuggestionsResponse> {
  const response = await fetch("/api/suggestions", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ features }),
  });

  if (!response.ok) {
    throw new Error(`Suggestions fetch failed: ${response.status}`);
  }

  return response.json();
}
