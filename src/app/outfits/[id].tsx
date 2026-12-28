import { useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import {
  AppText,
  ErrorState,
  LoadingState,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
} from "@/components/ui/design-system";
import { Radius, Spacing } from "@/constants/theme";
import {
  deleteOutfit,
  getOutfit,
  getOutfitRelationships,
  type Outfit,
} from "@/data/outfit-data";
import { getWardrobeItem, type WardrobeItem } from "@/data/wardrobe-data";
import { useTheme } from "@/hooks/use-theme";

export default function OutfitDetailsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [outfit, setOutfit] = useState<Outfit | null>(null);
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) {
      setError("This outfit link is missing an outfit ID.");
      setLoading(false);
      return;
    }

    Promise.all([getOutfit(id), getOutfitRelationships(id)])
      .then(async ([loadedOutfit, relationships]) => {
        if (!loadedOutfit) {
          setError("This outfit could not be found.");
          return;
        }

        const loadedItems = await Promise.all(
          relationships.map((relationship) => getWardrobeItem(relationship.itemId)),
        );
        setOutfit(loadedOutfit);
        setItems(loadedItems.filter((item): item is WardrobeItem => Boolean(item)));
      })
      .catch(() => setError("We could not load this outfit."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Loading outfit..." />
      </ScreenContainer>
    );

  if (error || !outfit)
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState
          description={error ?? "This outfit could not be found."}
          action={
            <SecondaryButton
              label="Back to outfits"
              onPress={() => router.replace("/(tabs)/outfits")}
            />
          }
        />
      </ScreenContainer>
    );

  const confirmDelete = () => {
    Alert.alert(
      "Delete this outfit?",
      "This removes the saved combination but keeps all wardrobe items.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete outfit",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteOutfit(outfit.id);
              router.replace("/(tabs)/outfits");
            } catch {
              setError("We could not delete this outfit. Please try again.");
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  return (
    <ScreenContainer>
      <AppText tone="accent" variant="caption">
        SAVED OUTFIT
      </AppText>
      <AppText variant="display">{outfit.name}</AppText>
      <AppText tone="secondary">
        {outfit.occasion} · {outfit.season}
      </AppText>
      <View style={[styles.summary, { backgroundColor: theme.surface }]}>
        <AppText tone="secondary" variant="caption">
          {items.length} {items.length === 1 ? "wardrobe item" : "wardrobe items"}
        </AppText>
        <AppText>{outfit.notes || "No notes added."}</AppText>
      </View>
      <View style={styles.itemList}>
        {items.length ? (
          items.map((item) => <OutfitItem key={item.id} item={item} />)
        ) : (
          <View style={[styles.missingItems, { backgroundColor: theme.warningSoft }]}>
            <AppText variant="title">Some pieces are no longer active</AppText>
            <AppText tone="secondary">
              Archived wardrobe items are hidden from this saved outfit.
            </AppText>
          </View>
        )}
      </View>
      <PrimaryButton
        label="Edit outfit"
        onPress={() =>
          router.push({ pathname: "/outfits/builder", params: { editId: outfit.id } })
        }
        disabled={deleting}
      />
      <PrimaryButton
        label="Create another outfit"
        onPress={() => router.push("/outfits/builder")}
        disabled={deleting}
      />
      <SecondaryButton
        label="Delete outfit"
        onPress={confirmDelete}
        disabled={deleting}
      />
      <SecondaryButton
        label="Back to outfits"
        onPress={() => router.replace("/(tabs)/outfits")}
        disabled={deleting}
      />
    </ScreenContainer>
  );
}

function OutfitItem({ item }: { item: WardrobeItem }) {
  const theme = useTheme();
  return (
    <View style={[styles.itemCard, { backgroundColor: theme.surface }]}>
      <View style={[styles.swatch, { backgroundColor: item.imageColor }]}>
        {item.imageUri ? (
          <Image
            source={{ uri: item.imageUri }}
            contentFit="contain"
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <AppText variant="caption">{item.imageLabel}</AppText>
        )}
      </View>
      <View style={styles.itemCopy}>
        <AppText variant="title">{item.name}</AppText>
        <AppText tone="secondary" variant="caption">
          {item.category} · {item.colour}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    borderRadius: Radius.large,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  itemList: { gap: Spacing.three },
  itemCard: {
    borderRadius: Radius.large,
    padding: Spacing.three,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  swatch: {
    width: 72,
    height: 72,
    borderRadius: Radius.medium,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  itemCopy: { flex: 1, gap: Spacing.one },
  missingItems: {
    borderRadius: Radius.large,
    padding: Spacing.four,
    gap: Spacing.two,
  },
});
