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

type ScoredItem = RecommendationRequest["wardrobe"][number] & {
  score: number;
};

const colourFamilies: Record<string, string[]> = {
  "earth tones": ["oat", "stone", "cocoa", "beige", "brown", "tan", "olive"],
  black: ["black", "charcoal", "grey"],
  white: ["white", "cream", "ivory", "oat"],
  blue: ["blue", "navy", "denim", "teal"],
  pink: ["pink", "rose", "coral", "blush"],
  green: ["green", "olive", "sage", "khaki"],
};

const categoryOrder = [
  "clothing",
  "tops",
  "top",
  "outerwear",
  "bottoms",
  "bottom",
  "footwear",
  "shoes",
  "accessories",
  "makeup",
];

export async function getOutfitSuggestions(
  request: RecommendationRequest,
): Promise<OutfitSuggestion[]> {
  if (!request.wardrobe.length) return [];
  await new Promise((resolve) => setTimeout(resolve, 350));

  const scoredItems = request.wardrobe
    .map((item) => ({ ...item, score: scoreItem(item, request) }))
    .sort((first, second) => second.score - first.score);
  const categories = [...new Set(scoredItems.map((item) => item.category))].sort(
    (first, second) => categoryRank(first) - categoryRank(second),
  );
  if (!categories.length)
    throw new RecommendationError(
      "malformed",
      "The recommendation response was empty.",
    );

  const groupedItems = new Map<string, ScoredItem[]>();
  for (const category of categories) {
    groupedItems.set(
      category,
      scoredItems.filter((item) => item.category === category).slice(0, 3),
    );
  }

  const suggestions = Array.from({ length: Math.min(3, scoredItems.length) }, (_, index) => {
    const selectedItems = categories
      .map((category) => {
        const candidates = groupedItems.get(category) ?? [];
        return candidates[index % candidates.length];
      })
      .filter((item): item is ScoredItem => Boolean(item));
    const itemIds = selectedItems.map((item) => item.id);
    const averageScore = selectedItems.length
      ? selectedItems.reduce((total, item) => total + item.score, 0) /
        selectedItems.length
      : 0;

    return {
      id: `suggestion-${Date.now()}-${index}`,
      itemIds,
      explanation: buildExplanation(request, selectedItems, index),
      confidenceNote: buildConfidenceNote(averageScore, selectedItems.length),
    };
  }).filter((suggestion) => suggestion.itemIds.length > 0);

  return suggestions;
}

function scoreItem(
  item: RecommendationRequest["wardrobe"][number],
  request: RecommendationRequest,
): number {
  const itemSeason = normalise(item.season);
  const itemOccasion = normalise(item.occasion);
  const itemColour = normalise(item.colour);
  const itemTags = item.tags.map(normalise);
  const context = normalise(`${request.request ?? ""} ${request.occasion}`);
  let score = 1;

  if (request.occasion && itemOccasion === normalise(request.occasion)) score += 5;
  if (request.season && itemSeason.includes(normalise(request.season))) score += 4;
  if (itemSeason.includes("all year")) score += 2;
  if (request.preferredColours.some((colour) => matchesColour(itemColour, colour)))
    score += 4;
  if (
    request.seasonalColourCategory &&
    matchesColour(itemColour, request.seasonalColourCategory)
  )
    score += 2;
  for (const preference of request.stylePreferences) {
    const style = normalise(preference);
    if (itemTags.some((tag) => tag.includes(style)) || context.includes(style))
      score += 3;
  }
  for (const word of context.split(/\s+/).filter(Boolean)) {
    if (itemTags.some((tag) => tag.includes(word)) || itemColour.includes(word))
      score += 1;
  }

  return score;
}

function matchesColour(itemColour: string, preferredColour: string): boolean {
  const preferred = normalise(preferredColour);
  if (itemColour.includes(preferred) || preferred.includes(itemColour)) return true;
  return (colourFamilies[preferred] ?? []).some(
    (colour) => itemColour.includes(colour),
  );
}

function buildExplanation(
  request: RecommendationRequest,
  items: ScoredItem[],
  variation: number,
): string {
  const context = request.occasion || "your day";
  const season = request.season ? ` for ${request.season}` : "";
  const style = request.stylePreferences[variation] ?? request.stylePreferences[0];
  const colour = request.preferredColours[variation] ?? request.preferredColours[0];
  const details = [
    style ? `${style.toLowerCase()} direction` : "balanced styling",
    colour ? `with ${colour.toLowerCase()} tones where available` : undefined,
    items.length ? `using ${items.length} pieces already in your wardrobe` : undefined,
  ].filter(Boolean);
  return `A ${details.join(" ")} for ${context}${season}.`;
}

function buildConfidenceNote(score: number, itemCount: number): string {
  if (itemCount < 2)
    return "This is a starting point because your wardrobe has limited matching categories.";
  if (score >= 8) return "Strong match for the selected context and preferences.";
  if (score >= 5) return "Good match based on the available wardrobe details.";
  return "A creative fallback using the closest available wardrobe pieces.";
}

function normalise(value: string): string {
  return value.trim().toLowerCase();
}

function categoryRank(category: string): number {
  const normalisedCategory = normalise(category);
  const index = categoryOrder.indexOf(normalisedCategory);
  return index === -1 ? categoryOrder.length : index;
}
