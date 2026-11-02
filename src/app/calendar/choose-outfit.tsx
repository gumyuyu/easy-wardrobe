import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import {
  AppText,
  LoadingState,
  ScreenContainer,
  SecondaryButton,
} from "@/components/ui/design-system";
import { Spacing, Radius } from "@/constants/theme";
import { getOutfitRelationships, getOutfits, type Outfit } from "@/data/outfit-data";
import { getWardrobeItems, type WardrobeItem } from "@/data/wardrobe-data";
import { useTheme } from "@/hooks/use-theme";

export default function ChooseOutfitScreen() {
  const router = useRouter();
  const theme = useTheme();
  const params = useLocalSearchParams<{ date?: string }>();
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getOutfits(), getWardrobeItems()])
      .then(([loadedOutfits, loadedItems]) => {
        setOutfits(loadedOutfits);
        setItems(loadedItems);
      })
      .finally(() => setLoading(false));
  }, []);

  const chooseOutfit = async (outfit: Outfit) => {
    const relationships = await getOutfitRelationships(outfit.id);
    const resolvedIds = relationships.map((relationship) => relationship.itemId);
    const resolvedItems = resolvedIds
      .map((itemId) => items.find((item) => item.id === itemId))
      .filter((item): item is WardrobeItem => Boolean(item));

    router.replace({
      pathname: "/calendar/add-ootd",
      params: {
        date: params.date,
        outfitId: outfit.id,
        outfitItemIds: resolvedItems.map((item) => item.id).join(","),
      },
    });
  };

  if (loading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Loading outfits..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <AppText tone="accent" variant="caption">SAVED OUTFITS</AppText>
      <AppText variant="display">Choose from outfit</AppText>
      {outfits.length ? (
        <ScrollView contentContainerStyle={styles.grid}>
          {outfits.map((outfit) => (
            <Pressable
              key={outfit.id}
              accessibilityRole="button"
              accessibilityLabel={`Choose ${outfit.name}`}
              onPress={() => chooseOutfit(outfit)}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <View style={[styles.preview, { backgroundColor: theme.accentSoft }]}> 
                <AppText tone="accent" variant="title">{outfit.name.slice(0, 1).toUpperCase()}</AppText>
              </View>
              <AppText variant="title" numberOfLines={2}>{outfit.name}</AppText>
              <AppText tone="secondary" variant="caption" numberOfLines={1}>{outfit.occasion} · {outfit.season}</AppText>
              <AppText tone="muted" variant="caption">{outfit.itemIds.length} items</AppText>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.empty, { backgroundColor: theme.surface }]}>
          <AppText variant="title">No saved outfits yet</AppText>
          <AppText tone="secondary">Create an outfit first, then choose it for an OOTD.</AppText>
        </View>
      )}
      <SecondaryButton label="Back" onPress={() => router.back()} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.three, paddingBottom: Spacing.four },
  card: { width: "48%", minHeight: 190, borderRadius: Radius.large, borderWidth: 1, padding: Spacing.three, gap: Spacing.two },
  preview: { height: 100, borderRadius: Radius.medium, alignItems: "center", justifyContent: "center" },
  empty: { minHeight: 150, borderRadius: Radius.large, padding: Spacing.four, alignItems: "center", justifyContent: "center", gap: Spacing.two },
});
