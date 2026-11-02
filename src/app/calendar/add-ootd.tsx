import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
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
import { Radius, Spacing } from "@/constants/theme";
import { getOotdEntry, saveOotdEntry } from "@/data/ootd-data";
import {
    getOutfitRelationships,
    getSectionForItem,
    type OutfitSection,
} from "@/data/outfit-data";
import { getWardrobeItems, type WardrobeItem } from "@/data/wardrobe-data";
import { useTheme } from "@/hooks/use-theme";
import { formatLocalDate, toLocalDateString } from "@/utils/local-date";

const sections: Array<{ key: OutfitSection; label: string }> = [
  { key: "top", label: "Top" },
  { key: "bottom", label: "Bottom" },
  { key: "outerwear", label: "Outerwear" },
  { key: "shoes", label: "Shoes" },
  { key: "accessories", label: "Accessories" },
  { key: "makeup", label: "Makeup" },
];

export default function AddOotdScreen() {
  const router = useRouter();
  const theme = useTheme();
  const params = useLocalSearchParams<{ date?: string; editId?: string; outfitId?: string }>();
  const [date] = useState(params.date ?? toLocalDateString());
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [selectedOutfit, setSelectedOutfit] = useState<string>();
  const [selected, setSelected] = useState<Partial<Record<OutfitSection, WardrobeItem[]>>>({});
  const [activeSection, setActiveSection] = useState<OutfitSection | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      getWardrobeItems(),
      getOotdEntry(params.date ?? date),
    ])
      .then(async ([loadedItems, existing]) => {
        setItems(loadedItems);
        if (existing) {
          setSelectedOutfit(existing.outfitId);
          const grouped: Partial<Record<OutfitSection, WardrobeItem[]>> = {};
          for (const itemId of existing.itemIds) {
            const item = loadedItems.find((entry) => entry.id === itemId);
            if (!item) continue;
            const section = getSectionForItem(item);
            grouped[section] = [...(grouped[section] ?? []), item];
          }
          setSelected(grouped);
        }
        if (params.outfitId) {
          setSelectedOutfit(params.outfitId);
          const relationships = await getOutfitRelationships(params.outfitId);
          const grouped: Partial<Record<OutfitSection, WardrobeItem[]>> = {};
          for (const relationship of relationships) {
            const item = loadedItems.find((entry) => entry.id === relationship.itemId);
            if (!item) continue;
            grouped[relationship.section] = [...(grouped[relationship.section] ?? []), item];
          }
          setSelected(grouped);
        }
      })
      .catch(() => setError("We could not load the OOTD form."))
      .finally(() => setLoading(false));
  }, [params.date, params.outfitId, date]);
  const uniqueSelectedItems = useMemo(
    () => [...new Map(Object.values(selected).flatMap((entries) => entries ?? []).map((item) => [item.id, item])).values()],
    [selected],
  );
  const selectedIds = new Set(uniqueSelectedItems.map((item) => item.id));

  const save = async () => {
    if (!uniqueSelectedItems.length)
      return setError("Choose at least one wardrobe item.");
    setSaving(true);
    setError(null);
    try {
      const entry = await saveOotdEntry(
        {
          date,
          title: `OOTD · ${formatLocalDate(date)}`,
          occasion: "Everyday",
          notes: "",
          itemIds: uniqueSelectedItems.map((item) => item.id),
          outfitId: selectedOutfit,
        },
        selectedOutfit,
      );
      router.replace({
        pathname: "/(tabs)/calendar",
        params: { date: entry.date },
      });
    } catch {
      setError("We could not save this OOTD entry.");
    } finally {
      setSaving(false);
    }
  };
  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Preparing OOTD form..." />
      </ScreenContainer>
    );
  if (error && !items.length)
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState
          description={error}
          action={
            <SecondaryButton
              label="Back to calendar"
              onPress={() => router.back()}
            />
          }
        />
      </ScreenContainer>
    );
  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <AppText tone="accent" variant="caption">
          OUTFIT OF THE DAY
        </AppText>
        <AppText variant="display">Create OOTD</AppText>
        <AppText tone="secondary" variant="caption">
          {formatLocalDate(date)}
        </AppText>
        <SecondaryButton
          label="Choose from outfit"
          onPress={() => router.push({ pathname: "/calendar/choose-outfit", params: { date } })}
        />
        {sections.map((section) => {
          const sectionItems = selected[section.key] ?? [];
          const activeItems = items.filter((item) =>
            getSectionForItem(item) === section.key &&
            !selectedIds.has(item.id),
          );
          return (
            <View key={section.key} style={[styles.section, { backgroundColor: theme.surface }]}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <AppText variant="title">{section.label}</AppText>
                  <View style={[styles.countBadge, { backgroundColor: theme.accentSoft }]}>
                    <AppText tone="accent" variant="caption">{sectionItems.length}</AppText>
                  </View>
                </View>
                <SecondaryButton
                  label={activeSection === section.key ? "Close choices" : "Add items"}
                  onPress={() => setActiveSection((current) => current === section.key ? null : section.key)}
                />
              </View>
              {sectionItems.length > 0 && (
                <View style={[styles.selectedGroup, { backgroundColor: theme.accentSoft }]}>
                  <AppText tone="accent" variant="caption">SELECTED</AppText>
                  {sectionItems.map((item) => (
                    <View key={item.id} style={[styles.selectedCard, { backgroundColor: theme.background }]}>
                      <View style={[styles.swatch, { backgroundColor: item.imageColor }]}>
                        <AppText variant="caption">{item.imageLabel}</AppText>
                      </View>
                      <View style={styles.selectedCopy}>
                        <AppText variant="title">{item.name}</AppText>
                        <AppText tone="secondary" variant="caption">{item.category} · {item.colour}</AppText>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${item.name}`}
                        onPress={() => setSelected((current) => ({
                          ...current,
                          [section.key]: (current[section.key] ?? []).filter((entry) => entry.id !== item.id),
                        }))}
                      >
                        <AppText tone="error" variant="caption">Remove</AppText>
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
              {activeSection === section.key && (
                <View style={[styles.inlineChoices, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
                  <AppText tone="secondary" variant="caption">AVAILABLE ITEMS</AppText>
                  {activeItems.length ? (
                    <ScrollView nestedScrollEnabled style={styles.choicesScroll}>
                      {activeItems.map((choice) => (
                        <Pressable
                          key={choice.id}
                          accessibilityRole="button"
                          accessibilityLabel={`Select ${choice.name}`}
                          onPress={() => setSelected((current) => ({
                            ...current,
                            [section.key]: [...(current[section.key] ?? []), choice],
                          }))}
                          style={[styles.option, { backgroundColor: theme.surface, borderColor: theme.border }]}
                        >
                          <View style={[styles.swatch, { backgroundColor: choice.imageColor }]} />
                          <View style={styles.selectedCopy}>
                            <AppText variant="title">{choice.name}</AppText>
                            <AppText tone="secondary" variant="caption">{choice.category} · {choice.colour}</AppText>
                          </View>
                          <View style={[styles.checkbox, { backgroundColor: theme.accentSoft }]}>
                            <AppText tone="accent" variant="caption">+</AppText>
                          </View>
                        </Pressable>
                      ))}
                    </ScrollView>
                  ) : (
                    <AppText tone="secondary" variant="caption">No more items available in this section.</AppText>
                  )}
                </View>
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
          label="Save OOTD"
          onPress={save}
          disabled={saving}
          loading={saving}
        />
        <SecondaryButton label="Cancel" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    padding: Spacing.four,
    paddingTop: Spacing.six,
    paddingBottom: Spacing.nine,
    gap: Spacing.three,
  },
  section: { borderRadius: Radius.large, padding: Spacing.four, gap: Spacing.three },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: Spacing.three },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", gap: Spacing.two },
  countBadge: { minWidth: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  selectedGroup: { borderRadius: Radius.medium, padding: Spacing.two, gap: Spacing.two },
  selectedCard: { flexDirection: "row", alignItems: "center", gap: Spacing.three, borderRadius: Radius.medium, padding: Spacing.two },
  selectedCopy: { flex: 1, gap: Spacing.one },
  swatch: { width: 52, height: 52, borderRadius: Radius.medium, alignItems: "center", justifyContent: "center" },
  inlineChoices: { borderWidth: 1, borderRadius: Radius.medium, padding: Spacing.three, gap: Spacing.two },
  choicesScroll: { maxHeight: 240 },
  option: { minHeight: 72, borderRadius: Radius.medium, borderWidth: 1, padding: Spacing.three, flexDirection: "row", alignItems: "center", gap: Spacing.three },
  checkbox: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
