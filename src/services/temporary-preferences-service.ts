import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export type WardrobePreferences = {
  onboardingComplete: boolean;
  preferredColors: string[];
  stylePreferences: string[];
  seasonalColor?: string;
  preferredOccasions: string[];
  currency: string;
  makeupRemindersEnabled: boolean;
};

const PREFERENCES_KEY = "wardrobewise.preferences.v1";

const defaultPreferences: WardrobePreferences = {
  onboardingComplete: false,
  preferredColors: [],
  stylePreferences: [],
  preferredOccasions: [],
  currency: "HKD",
  makeupRemindersEnabled: true,
};

// Temporary local service until the app has a persistent preferences repository.
export async function getWardrobePreferences(): Promise<WardrobePreferences> {
  const storedPreferences =
    Platform.OS === "web"
      ? typeof localStorage === "undefined"
        ? null
        : localStorage.getItem(PREFERENCES_KEY)
      : await SecureStore.getItemAsync(PREFERENCES_KEY);
  if (!storedPreferences) return defaultPreferences;

  try {
    return { ...defaultPreferences, ...JSON.parse(storedPreferences) };
  } catch {
    return defaultPreferences;
  }
}

export async function saveWardrobePreferences(
  preferences: WardrobePreferences,
): Promise<void> {
  const serializedPreferences = JSON.stringify(preferences);
  if (Platform.OS === "web") {
    if (typeof localStorage !== "undefined")
      localStorage.setItem(PREFERENCES_KEY, serializedPreferences);
    return;
  }
  await SecureStore.setItemAsync(PREFERENCES_KEY, serializedPreferences);
}

export async function clearWardrobePreferences(): Promise<void> {
  if (Platform.OS === "web") {
    if (typeof localStorage !== "undefined")
      localStorage.removeItem(PREFERENCES_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(PREFERENCES_KEY);
}
