import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

import {
  getOotdEntries,
  getOotdRelationships,
  replaceAllOotdData,
} from "@/data/ootd-data";
import {
  getOutfitRelationships,
  getOutfits,
  replaceAllOutfits,
} from "@/data/outfit-data";
import {
  getAllWardrobeItems,
  replaceAllWardrobeItems,
  type WardrobeItem,
} from "@/data/wardrobe-data";
import {
  getWardrobePreferences,
  saveWardrobePreferences,
  type WardrobePreferences,
} from "@/services/preferences-service";
import { parseBackupPayload } from "@/services/backup-validation";

export { parseBackupPayload } from "@/services/backup-validation";

export type BackupPayload = {
  exportVersion: 1;
  exportedAt: string;
  preferences: WardrobePreferences;
  wardrobeItems: WardrobeItem[];
  outfits: Awaited<ReturnType<typeof getOutfits>>;
  outfitRelationships: Awaited<ReturnType<typeof getOutfitRelationships>>[];
  ootdEntries: Awaited<ReturnType<typeof getOotdEntries>>;
  ootdRelationships: Awaited<ReturnType<typeof getOotdRelationships>>[];
};

export type BackupExportResult = {
  fileName: string;
  fileUri?: string;
  shared: boolean;
};

export async function exportLocalBackup(): Promise<BackupExportResult> {
  const [preferences, wardrobeItems, outfits, ootdEntries] = await Promise.all([
    getWardrobePreferences(),
    getAllWardrobeItems(),
    getOutfits(),
    getOotdEntries(),
  ]);
  const [outfitRelationships, ootdRelationships] = await Promise.all([
    Promise.all(outfits.map((outfit) => getOutfitRelationships(outfit.id))),
    Promise.all(ootdEntries.map((entry) => getOotdRelationships(entry.id))),
  ]);

  const payload: BackupPayload = {
    exportVersion: 1,
    exportedAt: new Date().toISOString(),
    preferences,
    wardrobeItems,
    outfits,
    outfitRelationships,
    ootdEntries,
    ootdRelationships,
  };
  const contents = JSON.stringify(payload, null, 2);
  const fileName = `easy-wardrobe-backup-${new Date()
    .toISOString()
    .replace(/[:.]/g, "-")}.json`;

  if (Platform.OS === "web") {
    downloadOnWeb(contents, fileName);
    return { fileName, shared: true };
  }

  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.write(contents);

  const available = await Sharing.isAvailableAsync();
  if (!available) return { fileName, fileUri: file.uri, shared: false };

  await Sharing.shareAsync(file.uri, {
    dialogTitle: "Share your Easy Wardrobe backup",
    mimeType: "application/json",
    UTI: "public.json",
  });
  return { fileName, fileUri: file.uri, shared: true };
}

export async function pickBackupPayload(): Promise<BackupPayload | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/json",
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;

  const uri = result.assets[0]?.uri;
  if (!uri) throw new Error("The selected backup has no readable file URI.");
  const contents =
    Platform.OS === "web"
      ? await fetch(uri).then((response) => response.text())
      : await new File(uri).text();
  return parseBackupPayload(contents);
}

export async function restoreLocalBackup(payload: BackupPayload): Promise<void> {
  const outfitRelationships = payload.outfitRelationships.flat();
  const ootdRelationships = payload.ootdRelationships.flat();
  await Promise.all([
    replaceAllWardrobeItems(payload.wardrobeItems),
    replaceAllOutfits({
      outfits: payload.outfits,
      relationships: outfitRelationships,
    }),
    replaceAllOotdData({
      entries: payload.ootdEntries,
      relationships: ootdRelationships,
    }),
    saveWardrobePreferences(payload.preferences),
  ]);
}

function downloadOnWeb(contents: string, fileName: string): void {
  const blob = new Blob([contents], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
