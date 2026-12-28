import type { BackupPayload } from "@/services/backup-service";

export function parseBackupPayload(contents: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(contents);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }

  if (!isRecord(parsed) || parsed.exportVersion !== 1)
    throw new Error("This backup version is not supported.");
  if (
    !isRecord(parsed.preferences) ||
    !Array.isArray(parsed.wardrobeItems) ||
    !Array.isArray(parsed.outfits) ||
    !Array.isArray(parsed.outfitRelationships) ||
    !Array.isArray(parsed.ootdEntries) ||
    !Array.isArray(parsed.ootdRelationships)
  )
    throw new Error("This backup is missing required data sections.");

  return parsed as unknown as BackupPayload;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
