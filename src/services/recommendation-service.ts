import type { WardrobeItem } from "@/data/wardrobe-data";

export type RecommendationRequest = {
  occasion: string;
  season: string;
  preferredColours: string[];
  seasonalColourCategory?: string;
  stylePreferences: string[];
  request?: string;
  wardrobe: Array<
    Pick<
      WardrobeItem,
      | "id"
      | "name"
      | "category"
      | "colour"
      | "season"
      | "occasion"
      | "tags"
      | "imageColor"
      | "imageLabel"
    >
  >;
};

export type OutfitSuggestion = {
  id: string;
  itemIds: string[];
  explanation: string;
  confidenceNote: string;
};

export type RecommendationErrorCode = "timeout" | "offline" | "malformed";

export class RecommendationError extends Error {
  constructor(
    public code: RecommendationErrorCode,
    message: string,
  ) {
    super(message);
  }
}

// Replace this adapter with an Axios call later. No credentials or images are sent.
export async function getOutfitSuggestions(
  request: RecommendationRequest,
): Promise<OutfitSuggestion[]> {
  if (!request.wardrobe.length) return [];
  await new Promise((resolve) => setTimeout(resolve, 350));
  const sorted = [...request.wardrobe].sort(
    (a, b) =>
      Number(b.occasion === request.occasion) -
      Number(a.occasion === request.occasion),
  );
  const uniqueItems = sorted.filter(
    (item, index, all) =>
      all.findIndex((candidate) => candidate.category === item.category) ===
      index,
  );
  if (!uniqueItems.length)
    throw new RecommendationError(
      "malformed",
      "The recommendation response was empty.",
    );
  return [
    {
      id: `suggestion-${Date.now()}`,
      itemIds: uniqueItems.slice(0, 3).map((item) => item.id),
      explanation: `A ${request.stylePreferences[0] ?? "balanced"} option for ${request.occasion || "your day"}, using pieces already in your wardrobe.`,
      confidenceNote:
        "Confidence is a helpful estimate, not a guarantee of suitability.",
    },
  ];
}
