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

export const wardrobeItems: WardrobeItem[] = [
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

export async function getWardrobeItems(): Promise<WardrobeItem[]> {
  return wardrobeItems.filter((item) => !item.archived);
}

export async function addWardrobeItem(item: WardrobeItem): Promise<void> {
  wardrobeItems.unshift(item);
}

export async function getWardrobeItem(
  id: string,
): Promise<WardrobeItem | undefined> {
  return wardrobeItems.find((item) => item.id === id && !item.archived);
}

export async function updateWardrobeItem(
  id: string,
  updates: Partial<WardrobeItem>,
): Promise<WardrobeItem> {
  const item = wardrobeItems.find((entry) => entry.id === id);
  if (!item) throw new Error("Wardrobe item not found");
  Object.assign(item, updates);
  return item;
}

export async function archiveWardrobeItem(id: string): Promise<void> {
  const item = wardrobeItems.find((entry) => entry.id === id);
  if (!item) throw new Error("Wardrobe item not found");
  item.archived = true;
}

export async function recordWardrobeItemWorn(
  id: string,
  date = new Date().toISOString(),
): Promise<WardrobeItem> {
  const item = wardrobeItems.find((entry) => entry.id === id);
  if (!item) throw new Error("Wardrobe item not found");
  item.wearCount += 1;
  item.lastWorn = date;
  return item;
}

export async function clearWardrobeItems(): Promise<void> {
  wardrobeItems.splice(0, wardrobeItems.length);
}
