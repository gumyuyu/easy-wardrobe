import AsyncStorage from "@react-native-async-storage/async-storage";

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

const storageKey = "easy-wardrobe.outfits.v1";

export type StoredOutfits = {
  outfits: Outfit[];
  relationships: OutfitItemRelationship[];
};

async function loadStoredOutfits(): Promise<StoredOutfits> {
  const serialized = await AsyncStorage.getItem(storageKey);
  if (!serialized) return { outfits: [], relationships: [] };

  try {
    return JSON.parse(serialized) as StoredOutfits;
  } catch {
    return { outfits: [], relationships: [] };
  }
}

async function saveStoredOutfits(data: StoredOutfits): Promise<void> {
  await AsyncStorage.setItem(storageKey, JSON.stringify(data));
}

export async function saveOutfit(
  draft: Omit<Outfit, "id" | "createdAt">,
  relationships: Array<Omit<OutfitItemRelationship, "outfitId">>,
): Promise<Outfit> {
  const stored = await loadStoredOutfits();
  const outfit: Outfit = {
    ...draft,
    id: `outfit-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  stored.outfits.unshift(outfit);
  stored.relationships.push(
    ...relationships.map((relationship) => ({
      ...relationship,
      outfitId: outfit.id,
    })),
  );
  await saveStoredOutfits(stored);
  return outfit;
}

export async function getOutfit(id: string): Promise<Outfit | undefined> {
  const stored = await loadStoredOutfits();
  return stored.outfits.find((outfit) => outfit.id === id);
}

export async function updateOutfit(
  id: string,
  draft: Omit<Outfit, "id" | "createdAt">,
  relationships: Array<Omit<OutfitItemRelationship, "outfitId">>,
): Promise<Outfit> {
  const stored = await loadStoredOutfits();
  const index = stored.outfits.findIndex((outfit) => outfit.id === id);
  const existing = stored.outfits[index];
  if (!existing) throw new Error("Outfit not found");

  const outfit: Outfit = {
    ...draft,
    id: existing.id,
    createdAt: existing.createdAt,
  };
  stored.outfits[index] = outfit;
  stored.relationships = stored.relationships.filter(
    (relationship) => relationship.outfitId !== id,
  );
  stored.relationships.push(
    ...relationships.map((relationship) => ({ ...relationship, outfitId: id })),
  );
  await saveStoredOutfits(stored);
  return outfit;
}

export async function getOutfits(): Promise<Outfit[]> {
  const stored = await loadStoredOutfits();
  return [...stored.outfits];
}

export async function getOutfitRelationships(
  id: string,
): Promise<OutfitItemRelationship[]> {
  const stored = await loadStoredOutfits();
  return stored.relationships.filter((relationship) => relationship.outfitId === id);
}

export async function deleteOutfit(id: string): Promise<void> {
  const stored = await loadStoredOutfits();
  stored.outfits = stored.outfits.filter((outfit) => outfit.id !== id);
  stored.relationships = stored.relationships.filter(
    (relationship) => relationship.outfitId !== id,
  );
  await saveStoredOutfits(stored);
}

export async function replaceAllOutfits(data: StoredOutfits): Promise<void> {
  await saveStoredOutfits(data);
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
  await saveStoredOutfits({ outfits: [], relationships: [] });
}
