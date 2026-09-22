import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, TextInput, View } from "react-native";

import {
    AppText,
    EmptyState,
    ErrorState,
    LoadingState,
    PrimaryButton,
    ScreenContainer,
    SecondaryButton,
} from "@/components/ui/design-system";
import { Radius, Spacing } from "@/constants/theme";
import {
    getSectionForItem,
    saveOutfit,
    type OutfitSection,
} from "@/data/outfit-data";
import { getWardrobeItems, type WardrobeItem } from "@/data/wardrobe-data";
import { useTheme } from "@/hooks/use-theme";

const sections: Array<{ key: OutfitSection; label: string }> = [
  { key: "top", label: "Top" },
  { key: "bottom", label: "Bottom" },
  { key: "outerwear", label: "Outerwear" },
  { key: "shoes", label: "Shoes" },
  { key: "accessories", label: "Accessories" },
  { key: "makeup", label: "Makeup" },
];

export default function OutfitBuilderScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [selected, setSelected] = useState<
    Partial<Record<OutfitSection, WardrobeItem>>
  >({});
  const [activeSection, setActiveSection] = useState<OutfitSection | null>(
    null,
  );
  const [name, setName] = useState("");
  const [occasion, setOccasion] = useState("");
  const [season, setSeason] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getWardrobeItems()
      .then(setItems)
      .catch(() => setError("We could not load wardrobe items."))
      .finally(() => setLoading(false));
  }, []);

  const activeItems = useMemo(
    () =>
      items.filter(
        (item) => activeSection && getSectionForItem(item) === activeSection,
      ),
    [activeSection, items],
  );
  const selectedIds = new Set(
    Object.values(selected)
      .filter(Boolean)
      .map((item) => item!.id),
  );

  const save = async () => {
    if (!name.trim()) return setError("Add an outfit name before saving.");
    const relationships = Object.entries(selected)
      .filter((entry): entry is [OutfitSection, WardrobeItem] =>
        Boolean(entry[1]),
      )
      .map(([section, item]) => ({ section, itemId: item.id }));
    if (!relationships.length)
      return setError("Select at least one wardrobe item.");
    setSaving(true);
    setError(null);
    try {
      const outfit = await saveOutfit(
        {
          name: name.trim(),
          occasion: occasion.trim() || "Everyday",
          season: season.trim() || "All year",
          notes: notes.trim(),
          itemIds: relationships.map((relationship) => relationship.itemId),
        },
        relationships,
      );
      router.replace({ pathname: "/outfits/[id]", params: { id: outfit.id } });
    } catch {
      setError("We could not save this outfit. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Loading wardrobe items..." />
      </ScreenContainer>
    );
  if (error && !items.length)
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState
          description={error}
          action={
            <SecondaryButton label="Back" onPress={() => router.back()} />
          }
        />
      </ScreenContainer>
    );

  return (
    <ScreenContainer>
      <AppText tone="accent" variant="caption">
        OUTFIT BUILDER
      </AppText>
      <AppText variant="display">Create outfit</AppText>
      <Field
        label="Outfit name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Monday meeting"
      />
      <Field
        label="Occasion"
        value={occasion}
        onChangeText={setOccasion}
        placeholder="e.g. Work, dinner"
      />
      <Field
        label="Season"
        value={season}
        onChangeText={setSeason}
        placeholder="e.g. Autumn"
      />
      <Field
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        multiline
        placeholder="A thought about this look"
      />
      {sections.map((section) => {
        const item = selected[section.key];
        return (
          <View
            key={section.key}
            style={[styles.section, { backgroundColor: theme.surface }]}
          >
            <View style={styles.sectionHeader}>
              <AppText variant="title">{section.label}</AppText>
              <SecondaryButton
                label={item ? "Change item" : "Add item"}
                onPress={() => setActiveSection(section.key)}
              />
            </View>
            {item ? (
              <View style={styles.selectedCard}>
                <View
                  style={[styles.swatch, { backgroundColor: item.imageColor }]}
                >
                  <AppText variant="caption">{item.imageLabel}</AppText>
                </View>
                <View style={styles.selectedCopy}>
                  <AppText variant="title">{item.name}</AppText>
                  <AppText tone="secondary" variant="caption">
                    {item.category} · Worn {item.wearCount} times
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.name}`}
                  onPress={() =>
                    setSelected((current) => ({
                      ...current,
                      [section.key]: undefined,
                    }))
                  }
                >
                  <AppText tone="error" variant="caption">
                    Remove
                  </AppText>
                </Pressable>
              </View>
            ) : (
              <AppText tone="secondary" variant="caption">
                No item selected yet.
              </AppText>
            )}
          </View>
        );
      })}
      {error && (
        <AppText tone="error" accessibilityRole="alert">
          {error}
        </AppText>
      )}
      <PrimaryButton
        label="Save outfit"
        onPress={save}
        disabled={saving}
        loading={saving}
      />
      <SecondaryButton label="Cancel" onPress={() => router.back()} />
      <Modal
        visible={activeSection !== null}
        animationType="slide"
        onRequestClose={() => setActiveSection(null)}
      >
        <View style={[styles.modal, { backgroundColor: theme.background }]}>
          <AppText variant="heading">
            Choose{" "}
            {sections
              .find((section) => section.key === activeSection)
              ?.label.toLowerCase()}
          </AppText>
          <AppText tone="secondary">
            Select one item. Choosing again replaces the current selection.
          </AppText>
          {activeItems.length ? (
            activeItems.map((item) => (
              <Pressable
                key={item.id}
                disabled={
                  selectedIds.has(item.id) &&
                  selected[activeSection!]?.id !== item.id
                }
                accessibilityRole="button"
                accessibilityLabel={`Select ${item.name}`}
                onPress={() => {
                  setSelected((current) => ({
                    ...current,
                    [activeSection!]: item,
                  }));
                  setActiveSection(null);
                }}
                style={[
                  styles.option,
                  {
                    backgroundColor: theme.surface,
                    opacity:
                      selectedIds.has(item.id) &&
                      selected[activeSection!]?.id !== item.id
                        ? 0.45
                        : 1,
                  },
                ]}
              >
                <View
                  style={[styles.swatch, { backgroundColor: item.imageColor }]}
                />
                <View>
                  <AppText variant="title">{item.name}</AppText>
                  <AppText tone="secondary" variant="caption">
                    {item.category} · {item.colour}
                  </AppText>
                </View>
              </Pressable>
            ))
          ) : (
            <EmptyState
              title="No matching pieces"
              description="Add another wardrobe item before building this outfit."
            />
          )}
          <SecondaryButton
            label="Close"
            onPress={() => setActiveSection(null)}
          />
        </View>
      </Modal>
    </ScreenContainer>
  );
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
  section: {
    borderRadius: Radius.large,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.three,
  },
  selectedCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  selectedCopy: { flex: 1, gap: Spacing.one },
  swatch: {
    width: 52,
    height: 52,
    borderRadius: Radius.medium,
    alignItems: "center",
    justifyContent: "center",
  },
  modal: {
    flex: 1,
    padding: Spacing.five,
    paddingTop: Spacing.nine,
    gap: Spacing.four,
  },
  option: {
    minHeight: 72,
    borderRadius: Radius.medium,
    padding: Spacing.three,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
});
