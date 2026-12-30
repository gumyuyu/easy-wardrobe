import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import {
  AppText,
  EmptyState,
  ErrorState,
  LoadingState,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
} from "@/components/ui/design-system";
import { MultiSelectField, SelectField } from "@/components/ui/form-fields";
import { Radius, Spacing } from "@/constants/theme";
import {
  getOutfit,
  getOutfitRelationships,
  getSectionForItem,
  saveOutfit,
  updateOutfit,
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
  const params = useLocalSearchParams<{ editId?: string }>();
  const editId = typeof params.editId === "string" ? params.editId : undefined;
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [selected, setSelected] = useState<
    Partial<Record<OutfitSection, WardrobeItem[]>>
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
    Promise.all([
      getWardrobeItems(),
      editId ? getOutfit(editId) : Promise.resolve(undefined),
      editId ? getOutfitRelationships(editId) : Promise.resolve([]),
    ])
      .then(([loadedItems, existing, relationships]) => {
        setItems(loadedItems);
        if (!existing) return;
        setName(existing.name);
        setOccasion(existing.occasion);
        setSeason(existing.season);
        setNotes(existing.notes);
        const grouped: Partial<Record<OutfitSection, WardrobeItem[]>> = {};
        for (const relationship of relationships) {
          const item = loadedItems.find((entry) => entry.id === relationship.itemId);
          if (!item) continue;
          grouped[relationship.section] = [
            ...(grouped[relationship.section] ?? []),
            item,
          ];
        }
        setSelected(grouped);
      })
      .catch(() => setError("We could not load wardrobe items."))
      .finally(() => setLoading(false));
  }, [editId]);

  const selectedIds = new Set(
    Object.values(selected)
      .flatMap((sectionItems) => sectionItems ?? [])
      .map((item) => item.id),
  );
  const activeItems = useMemo(
    () =>
      items.filter(
        (item) =>
          activeSection &&
          getSectionForItem(item) === activeSection &&
          !selectedIds.has(item.id),
      ),
    [activeSection, items, selected],
  );

  const save = async () => {
    if (!name.trim()) return setError("Add an outfit name before saving.");
    const relationships = Object.entries(selected).flatMap(
      ([section, sectionItems]) =>
        (sectionItems ?? []).map((item) => ({
          section: section as OutfitSection,
          itemId: item.id,
        })),
    );
    if (!relationships.length)
      return setError("Select at least one wardrobe item.");
    setSaving(true);
    setError(null);
    try {
      const draft = {
        name: name.trim(),
        occasion: occasion.trim() || "Everyday",
        season: season.trim() || "All year",
        notes: notes.trim(),
        itemIds: relationships.map((relationship) => relationship.itemId),
      };
      const outfit = editId
        ? await updateOutfit(editId, draft, relationships)
        : await saveOutfit(draft, relationships);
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
        <AppText variant="display">
          {editId ? "Edit outfit" : "Create outfit"}
        </AppText>
      <Field
        label="Outfit name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Monday meeting"
      />
      <SelectField
        label="Occasion"
        value={occasion}
        options={["Formal", "Casual", "Smart casual", "Versatile"]}
        onChange={setOccasion}
        placeholder="Choose an occasion"
      />
      <MultiSelectField
        label="Season"
        value={season}
        options={["Spring", "Summer", "Autumn", "Winter"]}
        onChange={setSeason}
      />
      {sections.map((section) => {
        const sectionItems = selected[section.key] ?? [];
        return (
          <View
            key={section.key}
            style={[styles.section, { backgroundColor: theme.surface }]}
          >
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <AppText variant="title">{section.label}</AppText>
                <View
                  style={[
                    styles.countBadge,
                    { backgroundColor: theme.accentSoft },
                  ]}
                >
                  <AppText tone="accent" variant="caption">
                    {sectionItems.length}
                  </AppText>
                </View>
              </View>
              <SecondaryButton
                label={
                  activeSection === section.key ? "Close choices" : "Add items"
                }
                onPress={() =>
                  setActiveSection((current) =>
                    current === section.key ? null : section.key,
                  )
                }
              />
            </View>
            {sectionItems.length > 0 && (
              <View>
                {/* <AppText tone="accent" variant="caption">SELECTED</AppText> */}
                {sectionItems.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.selectedCard,
                      { backgroundColor: theme.background },
                    ]}
                  >
                    <View
                      style={[
                        styles.swatch,
                        { backgroundColor: item.imageColor },
                      ]}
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
                          [section.key]: (current[section.key] ?? []).filter(
                            (entry) => entry.id !== item.id,
                          ),
                        }))
                      }
                    >
                      <AppText tone="error" variant="caption">
                        Remove
                      </AppText>
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
            {activeSection === section.key && (
              <View
                style={[
                  styles.inlineChoices,
                  {
                    borderColor: theme.border,
                    backgroundColor: theme.backgroundElement,
                  },
                ]}
              >
                <AppText tone="secondary" variant="caption">
                  AVAILABLE ITEMS
                </AppText>
                {activeItems.length ? (
                  <ScrollView nestedScrollEnabled style={styles.choicesScroll}>
                    {activeItems.map((choice) => (
                      <Pressable
                        key={choice.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Select ${choice.name}`}
                        onPress={() =>
                          setSelected((current) => ({
                            ...current,
                            [section.key]: [
                              ...(current[section.key] ?? []),
                              choice,
                            ],
                          }))
                        }
                        style={[
                          styles.option,
                          {
                            backgroundColor: theme.surface,
                            borderColor: theme.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.swatch,
                            { backgroundColor: choice.imageColor },
                          ]}
                        />
                        <View style={styles.selectedCopy}>
                          <AppText variant="title">{choice.name}</AppText>
                          <AppText tone="secondary" variant="caption">
                            {choice.category} · {choice.colour}
                          </AppText>
                        </View>
                        <View
                          style={[
                            styles.checkbox,
                            { backgroundColor: theme.accentSoft },
                          ]}
                        >
                          <AppText tone="accent" variant="caption">
                            +
                          </AppText>
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : (
                  <EmptyState
                    title="No matching pieces"
                    description="Add another wardrobe item before building this outfit."
                  />
                )}
              </View>
            )}
          </View>
        );
      })}
      <Field
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        multiline
        placeholder="A thought about this look"
      />
      {error && (
        <AppText tone="error" accessibilityRole="alert">
          {error}
        </AppText>
      )}
      <PrimaryButton
        label={editId ? "Save changes" : "Save outfit"}
        onPress={save}
        disabled={saving}
        loading={saving}
      />
      <SecondaryButton label="Cancel" onPress={() => router.back()} />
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
    borderRadius: Radius.medium,
    padding: Spacing.two,
  },
  selectedGroup: {
    borderRadius: Radius.medium,
    padding: Spacing.two,
    gap: Spacing.two,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  countBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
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
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#7A746B",
    alignItems: "center",
    justifyContent: "center",
  },
  inlineChoices: {
    borderWidth: 1,
    borderRadius: Radius.medium,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  choicesScroll: { maxHeight: 240 },
});
