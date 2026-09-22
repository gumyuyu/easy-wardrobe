import type { WardrobeItem } from "@/data/wardrobe-data";

export type OutfitSection =
  | "top"
  | "bottom"
  | "outerwear"
  | "shoes"
  | "accessories"
  | "makeup";

export type Outfit = {
  id: string;
  name: string;
  occasion: string;
  season: string;
  notes: string;
  itemIds: string[];
  createdAt: string;
};

export type OutfitItemRelationship = {
  outfitId: string;
  itemId: string;
  section: OutfitSection;
};

const outfits: Outfit[] = [];
const outfitItems: OutfitItemRelationship[] = [];

export async function saveOutfit(
  draft: Omit<Outfit, "id" | "createdAt">,
  relationships: Array<Omit<OutfitItemRelationship, "outfitId">>,
): Promise<Outfit> {
  const outfit: Outfit = {
    ...draft,
    id: `outfit-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  outfits.unshift(outfit);
  outfitItems.push(
    ...relationships.map((relationship) => ({
      ...relationship,
      outfitId: outfit.id,
    })),
  );
  return outfit;
}

export async function getOutfit(id: string): Promise<Outfit | undefined> {
  return outfits.find((outfit) => outfit.id === id);
}

export async function getOutfits(): Promise<Outfit[]> {
  return [...outfits];
}

export async function getOutfitRelationships(
  id: string,
): Promise<OutfitItemRelationship[]> {
  return outfitItems.filter((relationship) => relationship.outfitId === id);
}

export function getSectionForItem(item: WardrobeItem): OutfitSection {
  if (item.mainType === "makeup") return "makeup";
  if (item.mainType === "footwear") return "shoes";
  const subcategory = item.subcategory?.toLowerCase() ?? "";
  if (
    subcategory.includes("outer") ||
    subcategory.includes("jacket") ||
    subcategory.includes("coat")
  )
    return "outerwear";
  if (
    subcategory.includes("bottom") ||
    subcategory.includes("trouser") ||
    subcategory.includes("skirt")
  )
    return "bottom";
  if (item.category === "Clothing") return "top";
  return "accessories";
}

export async function clearOutfits(): Promise<void> {
  outfits.splice(0, outfits.length);
  outfitItems.splice(0, outfitItems.length);
}
