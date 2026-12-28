import AsyncStorage from "@react-native-async-storage/async-storage";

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

export type StoredOotdData = {
  entries: OotdEntry[];
  relationships: OotdRelationship[];
};

const storageKey = "easy-wardrobe.ootd.v1";

async function loadStoredOotd(): Promise<StoredOotdData> {
  const serialized = await AsyncStorage.getItem(storageKey);
  if (!serialized) return { entries: [], relationships: [] };

  try {
    const parsed = JSON.parse(serialized) as Partial<StoredOotdData>;
    return {
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      relationships: Array.isArray(parsed.relationships)
        ? parsed.relationships
        : [],
    };
  } catch {
    return { entries: [], relationships: [] };
  }
}

async function saveStoredOotd(data: StoredOotdData): Promise<void> {
  await AsyncStorage.setItem(storageKey, JSON.stringify(data));
}

export async function getOotdEntries(): Promise<OotdEntry[]> {
  const stored = await loadStoredOotd();
  return [...stored.entries];
}

export async function getOotdEntry(
  date: string,
): Promise<OotdEntry | undefined> {
  const stored = await loadStoredOotd();
  return stored.entries.find((entry) => entry.date === date);
}

export async function getOotdRelationships(
  id: string,
): Promise<OotdRelationship[]> {
  const stored = await loadStoredOotd();
  return stored.relationships.filter((relationship) => relationship.ootdId === id);
}

export async function replaceAllOotdData(data: StoredOotdData): Promise<void> {
  await saveStoredOotd(data);
}

export async function saveOotdEntry(
  draft: Omit<OotdEntry, "id" | "createdAt">,
  selectedOutfitId?: string,
): Promise<OotdEntry> {
  const stored = await loadStoredOotd();
  const uniqueItemIds = [...new Set(draft.itemIds)];
  const existing = stored.entries.find((entry) => entry.date === draft.date);
  const entry: OotdEntry = existing
    ? { ...existing, ...draft, itemIds: uniqueItemIds }
    : {
        ...draft,
        itemIds: uniqueItemIds,
        id: `ootd-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };

  if (existing) {
    const index = stored.entries.findIndex(
      (candidate) => candidate.id === existing.id,
    );
    stored.entries[index] = entry;
  } else {
    stored.entries.unshift(entry);
  }

  const previousItemIds = new Set(existing?.itemIds ?? []);
  stored.relationships = stored.relationships.filter(
    (relationship) => relationship.ootdId !== entry.id,
  );
  stored.relationships.push(
    ...uniqueItemIds.map((itemId) => ({ ootdId: entry.id, itemId })),
  );
  if (selectedOutfitId)
    stored.relationships.push({ ootdId: entry.id, outfitId: selectedOutfitId });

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

  await saveStoredOotd(stored);
  return entry;
}

export async function deleteOotdEntry(id: string): Promise<void> {
  const stored = await loadStoredOotd();
  const index = stored.entries.findIndex((entry) => entry.id === id);
  const entry = stored.entries[index];
  if (entry) {
    for (const itemId of entry.itemIds) {
      const item = await getWardrobeItem(itemId);
      if (item)
        await updateWardrobeItem(itemId, {
          wearCount: Math.max(0, item.wearCount - 1),
        });
    }
  }
  if (index >= 0) stored.entries.splice(index, 1);
  stored.relationships = stored.relationships.filter(
    (relationship) => relationship.ootdId !== id,
  );
  await saveStoredOotd(stored);
}

export async function clearOotdEntries(): Promise<void> {
  await saveStoredOotd({ entries: [], relationships: [] });
}
