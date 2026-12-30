import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import {
    AppText,
    ErrorState,
    LoadingState,
    PrimaryButton,
    ScreenContainer,
    SecondaryButton,
} from "@/components/ui/design-system";
import { MultiSelectField, SelectField } from "@/components/ui/form-fields";
import { Radius, Spacing } from "@/constants/theme";
import { getSectionForItem, saveOutfit } from "@/data/outfit-data";
import { getWardrobeItems, type WardrobeItem } from "@/data/wardrobe-data";
import { useTheme } from "@/hooks/use-theme";
import {
    getOutfitSuggestions,
    RecommendationError,
    type OutfitSuggestion,
} from "@/services/recommendation-service";
import { getWardrobePreferences } from "@/services/preferences-service";

const occasionOptions = ["Formal", "Casual", "Smart casual", "Versatile"];
const seasonOptions = ["Spring", "Summer", "Autumn", "Winter"];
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
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [wardrobeLoadError, setWardrobeLoadError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rejected, setRejected] = useState<string[]>([]);
  const [selectedSuggestionId, setSelectedSuggestionId] = useState<string | null>(
    null,
  );
  const [savingSuggestion, setSavingSuggestion] = useState<string | null>(null);

  const loadWardrobe = useCallback(async () => {
    setItemsLoading(true);
    setWardrobeLoadError(false);
    try {
      setItems(await getWardrobeItems());
    } catch {
      setWardrobeLoadError(true);
    } finally {
      setItemsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getWardrobeItems()
      .then((wardrobe) => {
        if (active) setItems(wardrobe);
      })
      .catch(() => {
        if (active) setWardrobeLoadError(true);
      })
      .finally(() => {
        if (active) setItemsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
      const availableSelectedIds = selectedItemIds.filter((id) =>
        wardrobe.some((item) => item.id === id),
      );
      setSelectedItemIds(availableSelectedIds);
      if (!wardrobe.length) {
        setSuggestions([]);
        setSelectedSuggestionId(null);
        setError(
          "Your wardrobe is empty. Add a few pieces first, then come back for outfit ideas.",
        );
        return;
      }
      const requestData = {
        occasion,
        season,
        selectedItemIds: availableSelectedIds,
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
            subcategory,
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
            subcategory,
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
        setError("Nothing quite fits those choices. Try another occasion or season.");
    } catch (caught) {
      if (caught instanceof RecommendationError) setError(caught.message);
      else if (caught instanceof Error && caught.message === "TIMEOUT")
        setError(
          "This is taking a little longer than expected. Please try again.",
        );
      else
        setError("I couldn't put together outfit ideas just now. Please try again.");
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
      <AppText variant="display">What are you dressing for?</AppText>
      <AppText tone="secondary">
        Choose an occasion and season. Add any preferences to find ideas from
        pieces you already own.
      </AppText>
      <View style={styles.contextFields}>
        <SelectField
          label="Occasion"
          value={occasion}
          options={occasionOptions}
          onChange={setOccasion}
          placeholder="Choose an occasion"
        />
        <MultiSelectField
          label="Season"
          value={season}
          options={seasonOptions}
          onChange={setSeason}
        />
      </View>
      <View style={styles.itemPicker}>
        <View style={styles.sectionHeading}>
          <AppText variant="title">Start with a piece</AppText>
          <AppText tone="secondary" variant="caption">
            Optional: choose pieces you want to wear. We will build each look
            around them.
          </AppText>
        </View>
        {itemsLoading ? (
          <AppText tone="muted" variant="caption">
            Loading your saved pieces...
          </AppText>
        ) : wardrobeLoadError ? (
          <View style={styles.loadError}>
            <AppText tone="error" variant="caption">
              We could not load your wardrobe.
            </AppText>
            <SecondaryButton
              label="Try again"
              onPress={loadWardrobe}
            />
          </View>
        ) : items.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.itemChoices}
          >
            {items.map((item) => {
              const isSelected = selectedItemIds.includes(item.id);
              const selectedText = isSelected
                ? { color: theme.onAccent }
                : undefined;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="checkbox"
                  accessibilityLabel={`${item.name}, ${item.category}`}
                  accessibilityState={{ checked: isSelected }}
                  onPress={() =>
                    setSelectedItemIds((current) =>
                      current.includes(item.id)
                        ? current.filter((id) => id !== item.id)
                        : [...current, item.id],
                    )
                  }
                  style={[
                    styles.itemChoice,
                    {
                      backgroundColor: isSelected
                        ? theme.accent
                        : theme.surface,
                      borderColor: isSelected ? theme.accent : theme.border,
                    },
                  ]}
                >
                  {item.imageUri ? (
                    <Image
                      source={{ uri: item.imageUri }}
                      contentFit="cover"
                      style={styles.itemSwatch}
                    />
                  ) : (
                    <View
                      style={[
                        styles.itemSwatch,
                        { backgroundColor: item.imageColor },
                      ]}
                    />
                  )}
                  <View style={styles.itemCopy}>
                    <AppText numberOfLines={1} style={selectedText}>
                      {item.name}
                    </AppText>
                    <AppText
                      tone={isSelected ? "primary" : "secondary"}
                      variant="caption"
                      numberOfLines={1}
                      style={selectedText}
                    >
                      {item.category}
                    </AppText>
                  </View>
                  {isSelected && (
                    <AppText
                      style={selectedText}
                      accessibilityLabel="Selected"
                    >
                      ✓
                    </AppText>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <AppText tone="muted" variant="caption">
            Add a few pieces to your wardrobe to build looks around them.
          </AppText>
        )}
      </View>
      <View
        style={[
          styles.preferences,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <View style={styles.sectionHeading}>
          <AppText variant="title">Make it yours</AppText>
          <AppText tone="secondary" variant="caption">
            Optional: choose what matters to you, or leave these blank.
          </AppText>
        </View>
        <ChipGroup
          label="Preferred colours"
          options={colourOptions}
          selected={colours}
          onToggle={(value) => toggle(colours, value, setColours)}
        />
        <ChipGroup
          label="Style"
          options={styleOptions}
          selected={stylePreferences}
          onToggle={(value) =>
            toggle(stylePreferences, value, setStylePreferences)
          }
        />
        <ChipGroup
          label="Colour season"
          options={seasonOptions}
          selected={seasonalColour ? [seasonalColour] : []}
          onToggle={(value) =>
            setSeasonalColour(seasonalColour === value ? "" : value)
          }
        />
        <Field
          label="Anything to keep in mind?"
          value={request}
          onChangeText={setRequest}
          placeholder="e.g. comfortable shoes or a chance of rain"
          multiline
        />
      </View>
      <PrimaryButton
        label="Show me outfit ideas"
        onPress={getSuggestions}
        loading={loading}
        disabled={loading || itemsLoading || wardrobeLoadError}
      />
      {loading && <LoadingState label="Putting a few looks together..." />}
      {error && !loading && (
        <ErrorState
          description={error}
          action={
            <SecondaryButton label="Try again" onPress={getSuggestions} />
          }
        />
      )}
      {!loading &&
        suggestions.map((suggestion, index) => (
          <SuggestionCard
            key={suggestion.id}
            number={index + 1}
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
            borderColor: theme.accent,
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
                    ? theme.accent
                    : theme.surface,
                  borderColor: isSelected ? theme.accent : theme.border,
                },
              ]}
            >
              <AppText
                tone={isSelected ? "accent" : "secondary"}
                variant="caption"
                style={isSelected ? { color: theme.onAccent } : undefined}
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
  number,
  suggestion,
  items,
  selected,
  onSelect,
  onSave,
  saving,
  onReject,
}: {
  number: number;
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
        <AppText variant="title">Look {number}</AppText>
        {selected && (
          <AppText tone="accent" variant="caption">Your pick</AppText>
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
          label={selected ? "Your pick" : "Choose this look"}
          onPress={onSelect}
          disabled={saving}
          accessibilityState={{ selected }}
        />
        <PrimaryButton
          label="Save this outfit"
          onPress={onSave}
          disabled={!selected || saving}
          loading={saving}
        />
        <SecondaryButton
          label="Skip this idea"
          onPress={onReject}
          disabled={saving}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contextFields: { gap: Spacing.four },
  itemPicker: { gap: Spacing.two },
  itemChoices: { gap: Spacing.two },
  itemChoice: {
    minWidth: 180,
    maxWidth: 240,
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.medium,
    borderWidth: 1.5,
  },
  itemSwatch: {
    width: 36,
    height: 36,
    borderRadius: Radius.small,
  },
  itemCopy: { flex: 1, minWidth: 0, gap: Spacing.one },
  loadError: { gap: Spacing.two },
  preferences: {
    borderRadius: Radius.large,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.four,
  },
  sectionHeading: { gap: Spacing.one },
  field: { gap: Spacing.two },
  input: {
    minHeight: 50,
    borderWidth: 2,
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
    borderWidth: 1.5,
    paddingHorizontal: Spacing.three,
    alignItems: "center",
    justifyContent: "center",
  },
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
