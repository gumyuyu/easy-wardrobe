import type { WardrobeItem } from "@/data/wardrobe-data";

export type RecommendationRequest = {
  occasion: string;
  season: string;
  selectedItemIds?: string[];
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
      | "subcategory"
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
  const categories = [...new Set(scoredItems.map(getCategoryKey))].sort(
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
      scoredItems.filter((item) => getCategoryKey(item) === category).slice(0, 3),
    );
  }

  const pinnedItems = scoredItems.filter((item) =>
    request.selectedItemIds?.includes(item.id),
  );
  const pinnedCategories = new Set(pinnedItems.map(getCategoryKey));
  const suggestions = Array.from({ length: Math.min(3, scoredItems.length) }, (_, index) => {
    const selectedItems = [
      ...pinnedItems,
      ...categories
        .filter((category) => !pinnedCategories.has(normalise(category)))
        .map((category) => {
          const candidates = groupedItems.get(category) ?? [];
          return candidates[index % candidates.length];
        })
        .filter((item): item is ScoredItem => Boolean(item)),
    ];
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
  const requestedSeasons = request.season
    .split(",")
    .map(normalise)
    .filter(Boolean);
  let score = 1;

  if (request.occasion && itemOccasion === normalise(request.occasion)) score += 5;
  if (requestedSeasons.some((season) => itemSeason.includes(season))) score += 4;
  if (itemSeason.includes("all year")) score += 2;
  if (request.preferredColours.some((colour) => matchesColour(itemColour, colour)))
    score += 4;
  if (
    request.seasonalColourCategory &&
    matchesColour(itemColour, request.seasonalColourCategory)
  )
    score += 2;
  if (
    request.wardrobe.some(
      (selectedItem) =>
        request.selectedItemIds?.includes(selectedItem.id) &&
        getCategoryKey(selectedItem) !== getCategoryKey(item) &&
        itemColour &&
        selectedItem.colour.trim() &&
        matchesColour(itemColour, selectedItem.colour),
    )
  )
    score += 4;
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
  const item = normalise(itemColour);
  const preferred = normalise(preferredColour);
  if (!item || !preferred) return false;
  if (item.includes(preferred) || preferred.includes(item)) return true;
  return Object.entries(colourFamilies).some(
    ([family, colours]) =>
      (family === item || colours.includes(item)) &&
      (family === preferred || colours.includes(preferred)),
  );
}

function buildExplanation(
  request: RecommendationRequest,
  items: ScoredItem[],
  variation: number,
): string {
  const context = request.occasion || "your day";
  const seasons = request.season
    .split(",")
    .map((season) => season.trim())
    .filter(Boolean);
  const seasonContext =
    seasons.length === 1
      ? ` in ${seasons[0]}`
      : seasons.length > 1
        ? ` for ${joinWithAnd(seasons)}`
        : "";
  const style = request.stylePreferences[variation] ?? request.stylePreferences[0];
  const colour = request.preferredColours[variation] ?? request.preferredColours[0];
  const pieceNames = items.map((item) => item.name);
  const pieces = joinWithAnd(pieceNames) || "pieces from your wardrobe";
  const styleNote = style ? ` It has a ${style.toLowerCase()} feel.` : "";
  const colourNote = colour
    ? ` The ${colour.toLowerCase()} tones tie it together.`
    : "";
  return `For ${context}${seasonContext}, try pairing ${pieces}.${styleNote}${colourNote}`;
}

function buildConfidenceNote(score: number, itemCount: number): string {
  if (itemCount < 2)
    return "Your wardrobe has one matching category so far, so treat this as a starting point.";
  if (score >= 8) return "A strong match for the occasion and preferences you picked.";
  if (score >= 5) return "A good match using pieces you already own.";
  return "Not an exact match, but a fresh combination from your wardrobe.";
}

function normalise(value: string): string {
  return value.trim().toLowerCase();
}

function joinWithAnd(values: string[]): string {
  if (values.length < 2) return values[0] ?? "";
  if (values.length === 2) return `${values[0]} and ${values[1]}`;
  return `${values.slice(0, -1).join(", ")}, and ${values.at(-1)}`;
}

function categoryRank(category: string): number {
  const normalisedCategory = normalise(category);
  const index = categoryOrder.indexOf(normalisedCategory);
  return index === -1 ? categoryOrder.length : index;
}

function getCategoryKey(
  item: Pick<RecommendationRequest["wardrobe"][number], "category" | "subcategory">,
): string {
  return normalise(item.subcategory || item.category);
}
