import {
    getWardrobeItem,
    recordWardrobeItemWorn,
    updateWardrobeItem,
} from "@/data/wardrobe-data";

export type OotdEntry = {
  id: string;
  date: string;
  title: string;
  outfitId?: string;
  itemIds: string[];
  notes: string;
  occasion: string;
  imageUri?: string;
  createdAt: string;
};

export type OotdRelationship = {
  ootdId: string;
  outfitId?: string;
  itemId?: string;
};

const entries: OotdEntry[] = [];
const relationships: OotdRelationship[] = [];

export async function getOotdEntries(): Promise<OotdEntry[]> {
  return [...entries];
}

export async function getOotdEntry(
  date: string,
): Promise<OotdEntry | undefined> {
  return entries.find((entry) => entry.date === date);
}

export async function saveOotdEntry(
  draft: Omit<OotdEntry, "id" | "createdAt">,
  selectedOutfitId?: string,
): Promise<OotdEntry> {
  const uniqueItemIds = [...new Set(draft.itemIds)];
  const existing = entries.find((entry) => entry.date === draft.date);
  const entry: OotdEntry = existing
    ? { ...existing, ...draft, itemIds: uniqueItemIds }
    : {
        ...draft,
        itemIds: uniqueItemIds,
        id: `ootd-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };

  if (existing) {
    const index = entries.findIndex(
      (candidate) => candidate.id === existing.id,
    );
    entries[index] = entry;
  } else {
    entries.unshift(entry);
  }

  const previousItemIds = new Set(existing?.itemIds ?? []);
  for (let index = relationships.length - 1; index >= 0; index -= 1) {
    if (relationships[index].ootdId === entry.id)
      relationships.splice(index, 1);
  }
  relationships.push(
    ...uniqueItemIds.map((itemId) => ({ ootdId: entry.id, itemId })),
  );
  if (selectedOutfitId)
    relationships.push({ ootdId: entry.id, outfitId: selectedOutfitId });
  for (const itemId of uniqueItemIds) {
    if (!previousItemIds.has(itemId))
      await recordWardrobeItemWorn(itemId, draft.date);
  }
  for (const itemId of previousItemIds) {
    if (!uniqueItemIds.includes(itemId)) {
      const item = await getWardrobeItem(itemId);
      if (item)
        await updateWardrobeItem(itemId, {
          wearCount: Math.max(0, item.wearCount - 1),
        });
    }
  }
  return entry;
}

export async function deleteOotdEntry(id: string): Promise<void> {
  const index = entries.findIndex((entry) => entry.id === id);
  const entry = entries[index];
  if (entry) {
    for (const itemId of entry.itemIds) {
      const item = await getWardrobeItem(itemId);
      if (item)
        await updateWardrobeItem(itemId, {
          wearCount: Math.max(0, item.wearCount - 1),
        });
    }
  }
  if (index >= 0) entries.splice(index, 1);
  for (let index = relationships.length - 1; index >= 0; index -= 1) {
    if (relationships[index].ootdId === id) relationships.splice(index, 1);
  }
}

export async function clearOotdEntries(): Promise<void> {
  entries.splice(0, entries.length);
  relationships.splice(0, relationships.length);
}
