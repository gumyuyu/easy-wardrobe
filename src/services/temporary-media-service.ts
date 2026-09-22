export type MediaEntryMethod = "camera" | "library";

export type WardrobeMedia = {
  uri: string;
  source: MediaEntryMethod;
};

// Temporary adapter until expo-camera and expo-image-picker are added to the app.
export async function pickWardrobeImage(
  method: MediaEntryMethod,
): Promise<WardrobeMedia | null> {
  return { uri: `placeholder://${method}`, source: method };
}
