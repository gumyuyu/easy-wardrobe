import { clearOotdEntries } from "@/data/ootd-data";
import { clearOutfits } from "@/data/outfit-data";
import { clearWardrobeItems } from "@/data/wardrobe-data";
import { clearWardrobePreferences } from "@/services/temporary-preferences-service";

export async function clearAllLocalData(): Promise<void> {
  await Promise.all([
    clearWardrobePreferences(),
    clearWardrobeItems(),
    clearOutfits(),
    clearOotdEntries(),
  ]);
}
