import { beforeEach, describe, expect, it, vi } from "vitest";

const storage = new Map<string, string>();

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => storage.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      storage.set(key, value);
    },
  },
}));

import { getOutfitRelationships, saveOutfit, updateOutfit } from "@/data/outfit-data";
import {
  getOotdRelationships,
  saveOotdEntry,
} from "@/data/ootd-data";
import { replaceAllWardrobeItems, getWardrobeItem } from "@/data/wardrobe-data";
import { getOutfitSuggestions } from "@/services/recommendation-service";
import { parseBackupPayload } from "@/services/backup-validation";

describe("recommendation service", () => {
  it("ranks items matching occasion, season, and preferred colour first", async () => {
    const suggestions = await getOutfitSuggestions({
      occasion: "Work",
      season: "Autumn",
      preferredColours: ["Blue"],
      stylePreferences: ["Polished"],
      wardrobe: [
        {
          id: "casual-red",
          name: "Casual red tee",
          category: "Clothing",
          colour: "Red",
          season: "Summer",
          occasion: "Casual",
          tags: ["Relaxed"],
          imageColor: "#f00",
          imageLabel: "Tee",
        },
        {
          id: "work-blue",
          name: "Blue work shirt",
          category: "Clothing",
          colour: "Navy",
          season: "Autumn",
          occasion: "Work",
          tags: ["Polished"],
          imageColor: "#00f",
          imageLabel: "Shirt",
        },
      ],
    });

    expect(suggestions[0]?.itemIds).toContain("work-blue");
    expect(suggestions[0]?.confidenceNote).toContain("match");
  });

  it("matches any season selected in the comma-separated season field", async () => {
    const suggestions = await getOutfitSuggestions({
      occasion: "",
      season: "Summer, Winter",
      preferredColours: [],
      stylePreferences: [],
      wardrobe: [
        {
          id: "winter-coat",
          name: "Winter coat",
          category: "Clothing",
          colour: "Black",
          season: "Winter",
          occasion: "Everyday",
          tags: [],
          imageColor: "#000",
          imageLabel: "Coat",
        },
        {
          id: "all-year-shirt",
          name: "All-year shirt",
          category: "Clothing",
          colour: "White",
          season: "All year",
          occasion: "Everyday",
          tags: [],
          imageColor: "#fff",
          imageLabel: "Shirt",
        },
      ],
    });

    expect(suggestions[0]?.itemIds).toContain("winter-coat");
  });

  it("keeps chosen pieces in each idea and ranks matching pieces higher", async () => {
    const suggestions = await getOutfitSuggestions({
      occasion: "",
      season: "",
      selectedItemIds: ["blue-top"],
      preferredColours: [],
      stylePreferences: [],
      wardrobe: [
        {
          id: "blue-top",
          name: "Navy top",
          category: "Clothing",
          subcategory: "Tops",
          colour: "Navy",
          season: "All year",
          occasion: "Everyday",
          tags: [],
          imageColor: "#00f",
          imageLabel: "Top",
        },
        {
          id: "blue-trousers",
          name: "Blue trousers",
          category: "Clothing",
          subcategory: "Bottoms",
          colour: "Blue",
          season: "All year",
          occasion: "Everyday",
          tags: [],
          imageColor: "#00a",
          imageLabel: "Trousers",
        },
        {
          id: "red-trousers",
          name: "Red trousers",
          category: "Clothing",
          subcategory: "Bottoms",
          colour: "Red",
          season: "All year",
          occasion: "Everyday",
          tags: [],
          imageColor: "#f00",
          imageLabel: "Trousers",
        },
      ],
    });

    expect(suggestions[0]?.itemIds).toContain("blue-top");
    expect(suggestions.every((suggestion) => suggestion.itemIds.includes("blue-top"))).toBe(true);
    expect(suggestions[0]?.itemIds).toContain("blue-trousers");
  });
});

describe("backup validation", () => {
  it("accepts a complete version-one payload", () => {
    const payload = parseBackupPayload(
      JSON.stringify({
        exportVersion: 1,
        exportedAt: "2026-12-28T00:00:00.000Z",
        preferences: {},
        wardrobeItems: [],
        outfits: [],
        outfitRelationships: [],
        ootdEntries: [],
        ootdRelationships: [],
      }),
    );

    expect(payload.exportVersion).toBe(1);
  });

  it("rejects malformed JSON and unsupported versions", () => {
    expect(() => parseBackupPayload("not json")).toThrow("not valid JSON");
    expect(() =>
      parseBackupPayload(JSON.stringify({ exportVersion: 2 })),
    ).toThrow("not supported");
  });
});

describe("local outfit and OOTD relationships", () => {
  beforeEach(() => storage.clear());

  it("replaces outfit relationships when an outfit is edited", async () => {
    const outfit = await saveOutfit(
      {
        name: "Work set",
        occasion: "Work",
        season: "Autumn",
        notes: "",
        itemIds: ["top-1"],
      },
      [{ itemId: "top-1", section: "top" }],
    );

    await updateOutfit(
      outfit.id,
      { ...outfit, name: "Updated work set" },
      [{ itemId: "shoe-1", section: "shoes" }],
    );

    expect(await getOutfitRelationships(outfit.id)).toEqual([
      { outfitId: outfit.id, itemId: "shoe-1", section: "shoes" },
    ]);
  });

  it("deduplicates OOTD item relationships and increments wear counts", async () => {
    await replaceAllWardrobeItems([
      {
        id: "top-1",
        name: "Top",
        brand: "Brand",
        mainType: "clothing",
        category: "Clothing",
        subcategory: "Tops",
        colour: "Blue",
        season: "Autumn",
        occasion: "Casual",
        tags: [],
        wearCount: 0,
        imageColor: "#000",
        imageLabel: "Top",
        createdAt: "2026-12-28",
      },
    ]);

    const entry = await saveOotdEntry(
      {
        date: "2026-12-28",
        title: "Today",
        itemIds: ["top-1", "top-1"],
        notes: "",
        occasion: "Casual",
      },
      "outfit-1",
    );

    expect(await getOotdRelationships(entry.id)).toEqual([
      { ootdId: entry.id, itemId: "top-1" },
      { ootdId: entry.id, outfitId: "outfit-1" },
    ]);
    expect((await getWardrobeItem("top-1"))?.wearCount).toBe(1);
  });
});
