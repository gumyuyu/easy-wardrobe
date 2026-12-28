import AsyncStorage from "@react-native-async-storage/async-storage";

export type WardrobeCategory = "Clothing" | "Footwear" | "Makeup";
export type WardrobeMainType = "clothing" | "footwear" | "makeup";
export type WardrobeSort = "recent" | "most-worn" | "least-worn" | "price";

export type WardrobeItem = {
  id: string;
  name: string;
  brand: string;
  mainType: WardrobeMainType;
  category: WardrobeCategory;
  subcategory?: string;
  colour: string;
  season: string;
  occasion: string;
  tags: string[];
  price?: number;
  currency?: string;
  purchaseDate?: string;
  openedDate?: string;
  manufacturerExpiryDate?: string;
  periodAfterOpening?: string;
  reminderEnabled?: boolean;
  reminderSnoozedUntil?: string;
  notes?: string;
  wearCount: number;
  lastWorn?: string;
  imageColor: string;
  imageLabel: string;
  imageUri?: string;
  productUrl?: string;
  createdAt: string;
  archived?: boolean;
};

const initialWardrobeItems: WardrobeItem[] = [
  {
    id: "everyday-knit",
    name: "Everyday knit",
    brand: "Morrow",
    mainType: "clothing",
    category: "Clothing",
    subcategory: "Tops",
    colour: "Oat",
    season: "Autumn",
    occasion: "Casual",
    tags: ["Neutral", "Casual"],
    price: 420,
    currency: "HKD",
    purchaseDate: "2026-08-14",
    wearCount: 8,
    lastWorn: "2026-09-05",
    imageColor: "#D7C3B2",
    imageLabel: "Knit",
    createdAt: "2026-08-14",
  },
  {
    id: "linen-trousers",
    name: "Linen trousers",
    brand: "Common Thread",
    mainType: "clothing",
    category: "Clothing",
    subcategory: "Bottoms",
    colour: "Stone",
    season: "Summer",
    occasion: "Casual",
    tags: ["Lightweight", "Relaxed"],
    price: 680,
    currency: "HKD",
    purchaseDate: "2026-07-22",
    wearCount: 3,
    lastWorn: "2026-08-02",
    imageColor: "#C6B9A7",
    imageLabel: "Linen",
    createdAt: "2026-07-22",
  },
  {
    id: "soft-leather-loafers",
    name: "Soft leather loafers",
    brand: "Atelier 9",
    mainType: "footwear",
    category: "Footwear",
    subcategory: "Loafers",
    colour: "Cocoa",
    season: "All year",
    occasion: "Work",
    tags: ["Polished", "Everyday"],
    price: 980,
    currency: "HKD",
    purchaseDate: "2026-06-18",
    wearCount: 12,
    lastWorn: "2026-09-07",
    imageColor: "#88685A",
    imageLabel: "Loafers",
    createdAt: "2026-06-18",
  },
  {
    id: "rose-lip-colour",
    name: "Rose lip colour",
    brand: "Lumen",
    mainType: "makeup",
    category: "Makeup",
    subcategory: "Lips",
    colour: "Rose",
    season: "All year",
    occasion: "Everyday",
    tags: ["Soft", "Go-to"],
    price: 190,
    currency: "HKD",
    purchaseDate: "2026-08-28",
    wearCount: 5,
    imageColor: "#C78583",
    imageLabel: "Lip",
    createdAt: "2026-08-28",
  },
];

const storageKey = "easy-wardrobe.items.v1";

async function loadItems(): Promise<WardrobeItem[]> {
  const serializedItems = await AsyncStorage.getItem(storageKey);
  if (!serializedItems) return initialWardrobeItems.map((item) => ({ ...item }));

  try {
    return JSON.parse(serializedItems) as WardrobeItem[];
  } catch {
    return initialWardrobeItems.map((item) => ({ ...item }));
  }
}

async function saveItems(items: WardrobeItem[]): Promise<void> {
  await AsyncStorage.setItem(storageKey, JSON.stringify(items));
}

export async function getWardrobeItems(): Promise<WardrobeItem[]> {
  const items = await loadItems();
  return items.filter((item) => !item.archived);
}

export async function getAllWardrobeItems(): Promise<WardrobeItem[]> {
  return loadItems();
}

export async function replaceAllWardrobeItems(
  items: WardrobeItem[],
): Promise<void> {
  await saveItems(items);
}

export async function addWardrobeItem(item: WardrobeItem): Promise<void> {
  const items = await loadItems();
  items.unshift(item);
  await saveItems(items);
}

export async function getWardrobeItem(
  id: string,
): Promise<WardrobeItem | undefined> {
  const items = await loadItems();
  const item = items.find((entry) => entry.id === id);
  return item?.archived ? undefined : item;
}

export async function updateWardrobeItem(
  id: string,
  updates: Partial<WardrobeItem>,
): Promise<WardrobeItem> {
  const items = await loadItems();
  const index = items.findIndex((entry) => entry.id === id);
  const item = items[index];
  if (!item) throw new Error("Wardrobe item not found");

  const updatedItem = { ...item, ...updates, id: item.id };
  items[index] = updatedItem;
  await saveItems(items);
  return updatedItem;
}

export async function archiveWardrobeItem(id: string): Promise<void> {
  await updateWardrobeItem(id, { archived: true });
}

export async function recordWardrobeItemWorn(
  id: string,
  date = new Date().toISOString(),
): Promise<WardrobeItem> {
  const items = await loadItems();
  const index = items.findIndex((entry) => entry.id === id);
  const item = items[index];
  if (!item) throw new Error("Wardrobe item not found");

  const updatedItem = {
    ...item,
    wearCount: item.wearCount + 1,
    lastWorn: date,
  };
  items[index] = updatedItem;
  await saveItems(items);
  return updatedItem;
}

export async function clearWardrobeItems(): Promise<void> {
  await saveItems([]);
}
