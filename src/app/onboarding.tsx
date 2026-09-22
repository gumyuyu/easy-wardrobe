import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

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
    getWardrobePreferences,
    saveWardrobePreferences,
    type WardrobePreferences,
} from "@/services/temporary-preferences-service";

const colorOptions = ["Black", "White", "Earth tones", "Blue", "Pink", "Green"];
const styleOptions = ["Minimal", "Casual", "Formal", "Vintage"];
const seasonalOptions = ["Spring", "Summer", "Autumn", "Winter"];

export default function OnboardingScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [step, setStep] = useState(1);
  const [preferences, setPreferences] = useState<WardrobePreferences>({
    onboardingComplete: false,
    preferredColors: [],
    stylePreferences: [],
    preferredOccasions: [],
    currency: "HKD",
    makeupRemindersEnabled: true,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getWardrobePreferences()
      .then((stored) => {
        if (stored.onboardingComplete) router.replace("/(tabs)" as never);
        setPreferences(stored);
      })
      .catch(() => setError("We could not load your preferences."))
      .finally(() => setIsLoading(false));
  }, [router]);

  const toggleValue = (
    key: "preferredColors" | "stylePreferences",
    value: string,
  ) => {
    setPreferences((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }));
  };

  const finishOnboarding = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await saveWardrobePreferences({
        ...preferences,
        onboardingComplete: true,
      });
      router.replace("/(tabs)" as never);
    } catch {
      setError("Your preferences could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Preparing your wardrobe..." />
      </ScreenContainer>
    );
  }

  if (error && !isSaving) {
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState
          description={error}
          action={
            <SecondaryButton label="Try again" onPress={() => setError(null)} />
          }
        />
      </ScreenContainer>
    );
  }

  const canContinue =
    preferences.preferredColors.length > 0 &&
    preferences.stylePreferences.length > 0;

  return (
    <ScreenContainer contentContainerStyle={styles.content}>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`Onboarding step ${step} of 2`}
        style={[styles.progressTrack, { backgroundColor: theme.border }]}
      >
        <View
          style={[
            styles.progressFill,
            {
              width: step === 1 ? "50%" : "100%",
              backgroundColor: theme.accent,
            },
          ]}
        />
      </View>

      {step === 1 ? (
        <>
          <View
            style={[styles.visual, { backgroundColor: theme.warningSoft }]}
            accessible
            accessibilityLabel="A simple wardrobe rail with three clothing shapes"
          >
            <View style={[styles.rail, { backgroundColor: theme.text }]} />
            <View
              style={[
                styles.hanger,
                styles.hangerOne,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            />
            <View
              style={[
                styles.hanger,
                styles.hangerTwo,
                {
                  backgroundColor: theme.successSoft,
                  borderColor: theme.border,
                },
              ]}
            />
            <View
              style={[
                styles.hanger,
                styles.hangerThree,
                {
                  backgroundColor: theme.accentSoft,
                  borderColor: theme.border,
                },
              ]}
            />
          </View>
          <AppText tone="accent" variant="caption">
            WELCOME TO
          </AppText>
          <AppText variant="display">WardrobeWise</AppText>
          <AppText tone="secondary" style={styles.intro}>
            Organise what you own, plan outfits and keep track of wardrobe use.
          </AppText>
          <PrimaryButton
            label="Start organising my wardrobe"
            onPress={() => setStep(2)}
          />
        </>
      ) : (
        <>
          <AppText tone="accent" variant="caption">
            STEP 2 OF 2
          </AppText>
          <AppText variant="heading">Make it feel like yours</AppText>
          <AppText tone="secondary">
            Choose a few preferences to help us shape your wardrobe.
          </AppText>

          <PreferenceGroup
            label="Preferred colours"
            options={colorOptions}
            selected={preferences.preferredColors}
            onToggle={(value) => toggleValue("preferredColors", value)}
          />
          <PreferenceGroup
            label="Style preferences"
            options={styleOptions}
            selected={preferences.stylePreferences}
            onToggle={(value) => toggleValue("stylePreferences", value)}
          />
          <PreferenceGroup
            label="Seasonal colour (optional)"
            options={seasonalOptions}
            selected={
              preferences.seasonalColor ? [preferences.seasonalColor] : []
            }
            onToggle={(value) =>
              setPreferences((current) => ({
                ...current,
                seasonalColor:
                  current.seasonalColor === value ? undefined : value,
              }))
            }
            singleSelect
          />

          {error && (
            <AppText tone="error" accessibilityRole="alert">
              {error}
            </AppText>
          )}
          <PrimaryButton
            label="Continue"
            onPress={finishOnboarding}
            disabled={!canContinue || isSaving}
            loading={isSaving}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip preferences for now"
            onPress={finishOnboarding}
            style={styles.skipButton}
          >
            <AppText tone="secondary" variant="caption">
              Skip for now
            </AppText>
          </Pressable>
        </>
      )}
    </ScreenContainer>
  );
}

function PreferenceGroup({
  label,
  options,
  selected,
  onToggle,
  singleSelect = false,
}: {
  label: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  singleSelect?: boolean;
}) {
  const theme = useTheme();

  return (
    <View style={styles.preferenceGroup}>
      <AppText variant="title">{label}</AppText>
      <View style={styles.chips}>
        {options.map((option) => {
          const isSelected = selected.includes(option);
          return (
            <Pressable
              key={option}
              accessibilityRole="checkbox"
              accessibilityLabel={`${label}: ${option}`}
              accessibilityState={{ checked: isSelected, selected: isSelected }}
              onPress={() => onToggle(option)}
              style={[
                styles.chip,
                { backgroundColor: theme.backgroundElement },
                isSelected && {
                  backgroundColor: theme.accentSoft,
                  borderColor: theme.accent,
                },
              ]}
            >
              <AppText
                tone={isSelected ? "accent" : "secondary"}
                variant="caption"
              >
                {singleSelect && isSelected ? `${option} selected` : option}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: Spacing.six, paddingBottom: Spacing.nine },
  progressTrack: { height: 6, borderRadius: Radius.pill, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: Radius.pill },
  visual: {
    height: 190,
    borderRadius: Radius.large,
    justifyContent: "flex-end",
    alignItems: "center",
    paddingBottom: Spacing.five,
  },
  rail: { width: "72%", height: 8, borderRadius: Radius.pill },
  hanger: {
    position: "absolute",
    bottom: 28,
    width: 54,
    height: 92,
    borderRadius: 18,
    borderWidth: 3,
  },
  hangerOne: { left: "22%", transform: [{ rotate: "-6deg" }] },
  hangerTwo: { transform: [{ translateY: -5 }] },
  hangerThree: { right: "22%", transform: [{ rotate: "6deg" }] },
  intro: { fontSize: 17, lineHeight: 25, marginBottom: Spacing.two },
  preferenceGroup: { gap: Spacing.three },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  chip: {
    minHeight: 44,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.four,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  skipButton: { minHeight: 44, alignItems: "center", justifyContent: "center" },
});
