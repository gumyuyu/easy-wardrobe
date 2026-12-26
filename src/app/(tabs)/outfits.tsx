import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  AppText,
  EmptyState,
  ErrorState,
  LoadingState,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/design-system";
import { Radius, Spacing } from "@/constants/theme";
import { getOutfits, type Outfit } from "@/data/outfit-data";
import { useTheme } from "@/hooks/use-theme";

export default function OutfitsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOutfits = useCallback(() => {
    setIsLoading(true);
    setError(null);
    getOutfits()
      .then(setOutfits)
      .catch(() => setError("We could not load your saved outfits."))
      .finally(() => setIsLoading(false));
  }, []);

  useFocusEffect(loadOutfits);

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <LoadingState label="Loading saved outfits..." />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <ErrorState
          description={error}
          action={<SecondaryButton label="Try again" onPress={loadOutfits} />}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: theme.background, paddingTop: insets.top },
      ]}
    >
      <FlatList
        data={outfits}
        keyExtractor={(outfit) => outfit.id}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.nine },
        ]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View>
                <AppText tone="accent" variant="caption">
                  YOUR LOOKBOOK
                </AppText>
                <AppText variant="display">Outfits</AppText>
              </View>
              <PrimaryButton
                label="Create outfit"
                onPress={() => router.push("/outfits/builder")}
              />
            </View>
            <AppText tone="secondary">
              Save combinations you love and reuse them when you need an idea.
            </AppText>
            <SecondaryButton
              label="Get styling advice"
              onPress={() => router.push("/outfits/ai-suggestions")}
            />
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open outfit ${item.name}`}
            onPress={() =>
              router.push({ pathname: "/outfits/[id]", params: { id: item.id } })
            }
            style={[styles.card, { backgroundColor: theme.surface }]}
          >
            <View style={styles.cardCopy}>
              <AppText variant="title">{item.name}</AppText>
              <AppText tone="secondary" variant="caption">
                {item.occasion} · {item.season}
              </AppText>
              <AppText tone="muted" variant="caption">
                {item.itemIds.length} {item.itemIds.length === 1 ? "item" : "items"}
              </AppText>
            </View>
            <AppText tone="accent" variant="caption">
              View
            </AppText>
          </Pressable>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <EmptyState
              title="Your lookbook is empty"
              description="Combine pieces from your wardrobe to save your first outfit."
              action={
                <PrimaryButton
                  label="Create your first outfit"
                  onPress={() => router.push("/outfits/builder")}
                />
              }
            />
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: Spacing.four, gap: Spacing.three },
  header: { gap: Spacing.three, paddingBottom: Spacing.two },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.three,
  },
  card: {
    minHeight: 92,
    borderRadius: Radius.large,
    padding: Spacing.four,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.three,
  },
  cardCopy: { flex: 1, gap: Spacing.one },
  separator: { height: Spacing.three },
  emptyContainer: { paddingTop: Spacing.six },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.four,
  },
});
