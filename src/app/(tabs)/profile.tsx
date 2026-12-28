import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Switch, View } from "react-native";

import {
    AppText,
    ErrorState,
    LoadingState,
    PrimaryButton,
    ScreenContainer,
    SecondaryButton,
} from "@/components/ui/design-system";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import {
    exportLocalBackup,
    pickBackupPayload,
    restoreLocalBackup,
} from "@/services/backup-service";
import { clearAllLocalData } from "@/services/local-data-service";
import {
    getWardrobePreferences,
    saveWardrobePreferences,
    type WardrobePreferences,
} from "@/services/preferences-service";

const styleOptions = ["Minimal", "Casual", "Formal","Vintage"];
const colourOptions = [
  "Black",
  "White",
  "Earth tones",
  "Blue",
  "Pink",
  "Green",
];
const seasonOptions = ["Spring", "Summer", "Autumn", "Winter"];

const defaultPreferences: WardrobePreferences = {
  onboardingComplete: true,
  preferredColors: [],
  stylePreferences: [],
  preferredOccasions: [],
  currency: "HKD",
  makeupRemindersEnabled: true,
};

export default function ProfileScreen() {
  const theme = useTheme();
  const [preferences, setPreferences] =
    useState<WardrobePreferences>(defaultPreferences);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    getWardrobePreferences()
      .then((stored) => setPreferences({ ...defaultPreferences, ...stored }))
      .catch(() => setError("We could not load your preferences."))
      .finally(() => setLoading(false));
  }, []);

  const toggle = (
    key: "stylePreferences" | "preferredColors" | "preferredOccasions",
    value: string,
  ) => {
    setPreferences((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }));
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveWardrobePreferences(preferences);
      Alert.alert(
        "Preferences saved",
        "You can update these choices again at any time.",
      );
    } catch {
      setError("Your preferences could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const exportData = async () => {
    setExporting(true);
    setError(null);
    try {
      const result = await exportLocalBackup();
      Alert.alert(
        result.shared ? "Backup exported" : "Backup file created",
        result.shared
          ? `${result.fileName} is ready to use.`
          : `The backup was created at ${result.fileUri ?? "the app cache"}.`,
      );
    } catch {
      setError("We could not export your local data. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const deleteData = () => {
    Alert.alert(
      "Delete all local data?",
      "This permanently removes your saved wardrobe, outfits, OOTD history, and preferences from this device. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete everything",
          style: "destructive",
          onPress: async () => {
            try {
              await clearAllLocalData();
              setPreferences(defaultPreferences);
              Alert.alert(
                "Local data deleted",
                "Your device data has been removed.",
              );
            } catch {
              setError("We could not delete all local data.");
            }
          },
        },
      ],
    );
  };

  const importData = async () => {
    setImporting(true);
    setError(null);
    try {
      const payload = await pickBackupPayload();
      if (!payload) return;
      setImporting(false);
      Alert.alert(
        "Replace local data?",
        "Restoring this backup will replace the wardrobe, outfits, OOTD history, and preferences currently on this device.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Restore backup",
            style: "destructive",
            onPress: async () => {
              setImporting(true);
              try {
                await restoreLocalBackup(payload);
                const restoredPreferences = await getWardrobePreferences();
                setPreferences({ ...defaultPreferences, ...restoredPreferences });
                Alert.alert("Backup restored", "Your local data has been restored.");
              } catch {
                setError("We could not restore this backup.");
              } finally {
                setImporting(false);
              }
            },
          },
        ],
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We could not read this backup.");
    } finally {
      setImporting(false);
    }
  };

  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Loading your profile..." />
      </ScreenContainer>
    );
  if (error && !preferences)
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState description={error} />
      </ScreenContainer>
    );

  return (
    <ScreenContainer>
      <AppText tone="accent" variant="caption">
        YOUR WARDROBEWISE PROFILE
      </AppText>
      <AppText variant="display">Profile</AppText>
      <AppText tone="secondary">
        Preferences are optional. You can change or clear them whenever you
        like.
      </AppText>

      <PreferenceSection
        title="Style preferences"
        options={styleOptions}
        selected={preferences.stylePreferences}
        onToggle={(value) => toggle("stylePreferences", value)}
      />
      <PreferenceSection
        title="Preferred colours"
        options={colourOptions}
        selected={preferences.preferredColors}
        onToggle={(value) => toggle("preferredColors", value)}
      />
      <PreferenceSection
        title="Seasonal-colour category"
        options={seasonOptions}
        selected={preferences.seasonalColor ? [preferences.seasonalColor] : []}
        onToggle={(value) =>
          setPreferences((current) => ({
            ...current,
            seasonalColor: current.seasonalColor === value ? undefined : value,
          }))
        }
        singleSelect
      />

      <View style={[styles.setting, { backgroundColor: theme.surface }]}>
        <View style={styles.settingCopy}>
          <AppText variant="title">Makeup reminders</AppText>
          <AppText tone="secondary" variant="caption">
            Reference reminders only, not safety guarantees. Always follow the
            manufacturer&apos;s guidance.
          </AppText>
        </View>
        <Switch
          value={preferences.makeupRemindersEnabled}
          onValueChange={(value) =>
            setPreferences((current) => ({
              ...current,
              makeupRemindersEnabled: value,
            }))
          }
          accessibilityLabel="Enable makeup reminders"
        />
      </View>
      <PrimaryButton
        label="Save preferences"
        onPress={save}
        loading={saving}
        disabled={saving}
      />

      <InfoSection title="AI recommendations">
        Recommendations use your selected preferences and saved wardrobe
        information. They do not use skin-tone, face, or body images.
      </InfoSection>
      <View style={[styles.infoSection, { backgroundColor: theme.surface }]}>
        <AppText variant="title">Backend connection</AppText>
        <View style={styles.statusRow}>
          <View
            style={[styles.statusDot, { backgroundColor: theme.success }]}
          />
          <AppText>Local-first mode active</AppText>
        </View>
        <AppText tone="secondary" variant="caption">
          No backend is connected. Current recommendations run from local saved
          data.
        </AppText>
      </View>
      <InfoSection title="Privacy">
        Your preferences and wardrobe records stay on this device in the current
        local implementation. The app does not request skin-tone or face images.
      </InfoSection>

      <View style={styles.dataSection}>
        <AppText variant="title">Your local data</AppText>
        <SecondaryButton
          label="Export local data"
          onPress={exportData}
          loading={exporting}
          disabled={exporting || importing}
        />
        <SecondaryButton
          label="Import backup"
          onPress={importData}
          loading={importing}
          disabled={exporting || importing}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Delete all local data"
          onPress={deleteData}
          style={styles.deleteButton}
        >
          <AppText tone="error" variant="caption">
            Delete all local data
          </AppText>
        </Pressable>
      </View>
      {error && (
        <AppText tone="error" accessibilityRole="alert">
          {error}
        </AppText>
      )}
    </ScreenContainer>
  );
}

function InfoSection({ title, children }: { title: string; children: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.infoSection, { backgroundColor: theme.surface }]}>
      <AppText variant="title">{title}</AppText>
      <AppText tone="secondary">{children}</AppText>
    </View>
  );
}

function PreferenceSection({
  title,
  options,
  selected,
  onToggle,
  singleSelect = false,
}: {
  title: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  singleSelect?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.preferenceSection}>
      <AppText variant="title">{title}</AppText>
      <View style={styles.chips}>
        {options.map((option) => {
          const isSelected = selected.includes(option);
          return (
            <Pressable
              key={option}
              accessibilityRole={singleSelect ? "radio" : "checkbox"}
              accessibilityLabel={`${title}: ${option}`}
              accessibilityState={{ selected: isSelected, checked: isSelected }}
              onPress={() => onToggle(option)}
              style={[
                styles.chip,
                {
                  backgroundColor: isSelected
                    ? theme.accentSoft
                    : theme.backgroundElement,
                  borderColor: isSelected ? theme.accent : "transparent",
                },
              ]}
            >
              <AppText
                tone={isSelected ? "accent" : "secondary"}
                variant="caption"
              >
                {option}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  preferenceSection: { gap: Spacing.three },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  chip: {
    minHeight: 44,
    borderRadius: Radius.pill,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    alignItems: "center",
    justifyContent: "center",
  },
  setting: {
    borderRadius: Radius.large,
    padding: Spacing.four,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  settingCopy: { flex: 1, gap: Spacing.one },
  infoSection: {
    borderRadius: Radius.large,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  statusRow: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  statusDot: { width: 10, height: 10, borderRadius: Radius.pill },
  dataSection: { gap: Spacing.three },
  deleteButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
