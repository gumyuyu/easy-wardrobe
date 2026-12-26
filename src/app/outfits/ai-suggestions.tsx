import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import {
    AppText,
    ErrorState,
    LoadingState,
    PrimaryButton,
    ScreenContainer,
    SecondaryButton,
} from "@/components/ui/design-system";
import { Radius, Spacing } from "@/constants/theme";
import { getSectionForItem, saveOutfit } from "@/data/outfit-data";
import { getWardrobeItems, type WardrobeItem } from "@/data/wardrobe-data";
import { useTheme } from "@/hooks/use-theme";
import {
    getOutfitSuggestions,
    RecommendationError,
    type OutfitSuggestion,
} from "@/services/recommendation-service";
import { getWardrobePreferences } from "@/services/temporary-preferences-service";

const disclaimer =
  "These suggestions are generated from your saved wardrobe and selected preferences. They may be inaccurate or unsuitable. Use your own judgement.";
const styleOptions = ["Minimal", "Casual", "Formal", "Vintage"];
const colourOptions = [
  "Black",
  "White",
  "Earth tones",
  "Blue",
  "Pink",
  "Green",
];

export default function AiSuggestionsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [occasion, setOccasion] = useState("");
  const [season, setSeason] = useState("");
  const [request, setRequest] = useState("");
  const [colours, setColours] = useState<string[]>([]);
  const [stylePreferences, setStylePreferences] = useState<string[]>([]);
  const [seasonalColour, setSeasonalColour] = useState("");
  const [suggestions, setSuggestions] = useState<OutfitSuggestion[]>([]);
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rejected, setRejected] = useState<string[]>([]);
  const [selectedSuggestionId, setSelectedSuggestionId] = useState<string | null>(
    null,
  );
  const [savingSuggestion, setSavingSuggestion] = useState<string | null>(null);

  const toggle = (
    values: string[],
    value: string,
    setValues: (next: string[]) => void,
  ) =>
    setValues(
      values.includes(value)
        ? values.filter((entry) => entry !== value)
        : [...values, value],
    );

  const getSuggestions = async () => {
    setLoading(true);
    setError(null);
    try {
      const [wardrobe, preferences] = await Promise.all([
        getWardrobeItems(),
        getWardrobePreferences(),
      ]);
      setItems(wardrobe);
      const requestData = {
        occasion,
        season,
        preferredColours: colours.length
          ? colours
          : preferences.preferredColors,
        seasonalColourCategory: seasonalColour,
        stylePreferences: stylePreferences.length
          ? stylePreferences
          : preferences.stylePreferences,
        request,
        wardrobe: wardrobe.map(
          ({
            id,
            name,
            category,
            colour,
            season: itemSeason,
            occasion: itemOccasion,
            tags,
            imageColor,
            imageLabel,
          }) => ({
            id,
            name,
            category,
            colour,
            season: itemSeason,
            occasion: itemOccasion,
            tags,
            imageColor,
            imageLabel,
          }),
        ),
      };
      const result = await withTimeout(getOutfitSuggestions(requestData), 5000);
      const usableSuggestions = result
        .filter((suggestion) => !rejected.includes(suggestion.id))
        .slice(0, 3);
      setSuggestions(usableSuggestions);
      setSelectedSuggestionId(usableSuggestions[0]?.id ?? null);
      if (!usableSuggestions.length)
        setError(
          "No suitable suggestions were returned. Try adjusting the context.",
        );
    } catch (caught) {
      if (caught instanceof RecommendationError) setError(caught.message);
      else if (caught instanceof Error && caught.message === "TIMEOUT")
        setError(
          "Suggestions took too long. Check your connection and try again.",
        );
      else
        setError(
          "Suggestions are unavailable right now. Please check your connection and try again.",
        );
    } finally {
      setLoading(false);
    }
  };

  const saveSuggestion = async (suggestion: OutfitSuggestion) => {
    setSavingSuggestion(suggestion.id);
    const selectedItems = items.filter((item) =>
      suggestion.itemIds.includes(item.id),
    );
    const relationships = selectedItems.map((item) => ({
      itemId: item.id,
      section: getSectionForItem(item),
    }));
    try {
      const outfit = await saveOutfit(
        {
          name: `${occasion || "Everyday"} suggestion`,
          occasion: occasion || "Everyday",
          season: season || "All year",
          notes: suggestion.explanation,
          itemIds: suggestion.itemIds,
        },
        relationships,
      );
      router.replace({ pathname: "/outfits/[id]", params: { id: outfit.id } });
    } catch {
      setError("This suggestion could not be saved. Please try again.");
    } finally {
      setSavingSuggestion(null);
    }
  };

  return (
    <ScreenContainer>
      <AppText tone="accent" variant="caption">
        WARDROBEWISE RECOMMENDATIONS
      </AppText>
      <AppText variant="display">Find an outfit</AppText>
      <AppText tone="secondary">
        Tell us a little about the moment. We only use saved wardrobe details
        and selected preferences.
      </AppText>
      <View style={[styles.disclaimer, { backgroundColor: theme.warningSoft }]}>
        <AppText tone="secondary" variant="caption">
          {disclaimer}
        </AppText>
      </View>
      <Field
        label="Occasion"
        value={occasion}
        onChangeText={setOccasion}
        placeholder="e.g. work, dinner"
      />
      <Field
        label="Season"
        value={season}
        onChangeText={setSeason}
        placeholder="e.g. autumn"
      />
      <ChipGroup
        label="Preferred colours"
        options={colourOptions}
        selected={colours}
        onToggle={(value) => toggle(colours, value, setColours)}
      />
      <ChipGroup
        label="Style preferences"
        options={styleOptions}
        selected={stylePreferences}
        onToggle={(value) =>
          toggle(stylePreferences, value, setStylePreferences)
        }
      />
      <ChipGroup
        label="Seasonal-colour category"
        options={["Spring", "Summer", "Autumn", "Winter"]}
        selected={seasonalColour ? [seasonalColour] : []}
        onToggle={(value) =>
          setSeasonalColour(seasonalColour === value ? "" : value)
        }
      />
      <Field
        label="Anything else? (optional)"
        value={request}
        onChangeText={setRequest}
        placeholder="comfortable, formal, suitable for a rainy day"
        multiline
      />
      <PrimaryButton
        label="Get Suggestions"
        onPress={getSuggestions}
        loading={loading}
        disabled={loading}
      />
      {loading && <LoadingState label="Thinking through your wardrobe..." />}
      {error && !loading && (
        <ErrorState
          description={error}
          action={
            <SecondaryButton label="Try again" onPress={getSuggestions} />
          }
        />
      )}
      {!loading &&
        suggestions.map((suggestion) => (
          <SuggestionCard
            key={suggestion.id}
            suggestion={suggestion}
            items={items}
            selected={selectedSuggestionId === suggestion.id}
            onSelect={() => setSelectedSuggestionId(suggestion.id)}
            onSave={() => saveSuggestion(suggestion)}
            saving={savingSuggestion === suggestion.id}
            onReject={() => {
              setRejected((current) => [...current, suggestion.id]);
              setSuggestions((current) => {
                const remaining = current.filter(
                  (entry) => entry.id !== suggestion.id,
                );
                if (selectedSuggestionId === suggestion.id)
                  setSelectedSuggestionId(remaining[0]?.id ?? null);
                return remaining;
              });
            }}
          />
        ))}
      {!loading && suggestions.length > 0 && (
        <SecondaryButton
          label="Request another result"
          onPress={getSuggestions}
        />
      )}
    </ScreenContainer>
  );
}

async function withTimeout<T>(
  promise: Promise<T>,
  milliseconds: number,
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("TIMEOUT")), milliseconds),
    ),
  ]);
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="bodyMedium">{label}</AppText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        multiline={multiline}
        accessibilityLabel={label}
        style={[
          styles.input,
          multiline && styles.multiline,
          {
            color: theme.text,
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      />
    </View>
  );
}

function ChipGroup({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="bodyMedium">{label}</AppText>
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

function SuggestionCard({
  suggestion,
  items,
  selected,
  onSelect,
  onSave,
  saving,
  onReject,
}: {
  suggestion: OutfitSuggestion;
  items: WardrobeItem[];
  selected: boolean;
  onSelect: () => void;
  onSave: () => void;
  saving: boolean;
  onReject: () => void;
}) {
  const theme = useTheme();
  const selectedItems = items.filter((item) =>
    suggestion.itemIds.includes(item.id),
  );
  return (
    <View
      style={[
        styles.suggestion,
        {
          backgroundColor: theme.surface,
          borderColor: selected ? theme.accent : theme.border,
        },
      ]}
    >
      <View style={styles.previewRow}>
        {selectedItems.map((item) => (
          <View
            key={item.id}
            style={[styles.preview, { backgroundColor: item.imageColor }]}
          >
            <AppText variant="caption">{item.imageLabel}</AppText>
          </View>
        ))}
      </View>
      <View style={styles.suggestionHeader}>
        <AppText variant="title">A considered combination</AppText>
        {selected && (
          <AppText tone="accent" variant="caption">
            SELECTED
          </AppText>
        )}
      </View>
      {selectedItems.map((item) => (
        <AppText key={item.id} tone="secondary" variant="caption">
          {item.name}
        </AppText>
      ))}
      <AppText>{suggestion.explanation}</AppText>
      <AppText tone="muted" variant="caption">
        {suggestion.confidenceNote}
      </AppText>
      <View style={styles.actions}>
        <SecondaryButton
          label={selected ? "Selected look" : "Select this look"}
          onPress={onSelect}
          disabled={saving}
          accessibilityState={{ selected }}
        />
        <PrimaryButton
          label="Save selected outfit"
          onPress={onSave}
          disabled={!selected || saving}
          loading={saving}
        />
        <SecondaryButton label="Reject" onPress={onReject} disabled={saving} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.two },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.four,
    fontSize: 16,
  },
  multiline: {
    minHeight: 90,
    paddingTop: Spacing.three,
    textAlignVertical: "top",
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  chip: {
    minHeight: 44,
    borderRadius: Radius.pill,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    alignItems: "center",
    justifyContent: "center",
  },
  disclaimer: { borderRadius: Radius.medium, padding: Spacing.three },
  suggestion: {
    borderRadius: Radius.large,
    padding: Spacing.four,
    gap: Spacing.two,
    borderWidth: 2,
  },
  suggestionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
  },
  previewRow: { flexDirection: "row", gap: Spacing.two },
  preview: {
    width: 72,
    height: 72,
    borderRadius: Radius.medium,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: { gap: Spacing.two, marginTop: Spacing.two },
});
