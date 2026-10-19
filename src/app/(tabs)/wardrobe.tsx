import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import {
    FlatList,
    Pressable,
    StyleSheet,
    TextInput,
    View,
    useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
    AppText,
    EmptyState,
    ErrorState,
    LoadingState,
    PrimaryButton,
    SecondaryButton,
} from "@/components/ui/design-system";
import { Radius, Shadows, Spacing } from "@/constants/theme";
import {
    getWardrobeItems,
    type WardrobeCategory,
    type WardrobeItem,
    type WardrobeSort,
} from "@/data/wardrobe-data";
import { useTheme } from "@/hooks/use-theme";

const categories: Array<"All" | WardrobeCategory> = [
  "All",
  "Clothing",
  "Footwear",
  "Makeup",
];
const filterGroups = [
  { label: "Colour", key: "colour", values: ["Oat", "Stone", "Cocoa", "Rose"] },
  { label: "Season", key: "season", values: ["Summer", "Autumn", "All year"] },
  {
    label: "Occasion",
    key: "occasion",
    values: ["Casual", "Work", "Everyday"],
  },
  {
    label: "Wear frequency",
    key: "wear",
    values: ["Worn often", "Worn less than 5 times"],
  },
] as const;
const sortOptions: Array<{ label: string; value: WardrobeSort }> = [
  { label: "Recently added", value: "recent" },
  { label: "Most worn", value: "most-worn" },
  { label: "Least worn", value: "least-worn" },
  { label: "Price", value: "price" },
];

export default function WardrobeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | WardrobeCategory>("All");
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);
  const [sort, setSort] = useState<WardrobeSort>("recent");
  const [showFilters, setShowFilters] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getWardrobeItems()
      .then(setItems)
      .catch(() => setError("We could not load your wardrobe."))
      .finally(() => setIsLoading(false));
  }, []);

  const filteredItems = items
    .filter((item) => category === "All" || item.category === category)
    .filter((item) =>
      `${item.name} ${item.brand}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .filter((item) =>
      selectedFilters.every((filter) => {
        const [key, value] = filter.split(":");
        if (key === "colour" || key === "season" || key === "occasion")
          return item[key] === value;
        if (value === "Worn often") return item.wearCount >= 5;
        return item.wearCount < 5;
      }),
    )
    .slice()
    .sort((first, second) => {
      if (sort === "most-worn") return second.wearCount - first.wearCount;
      if (sort === "least-worn") return first.wearCount - second.wearCount;
      if (sort === "price") return (second.price ?? 0) - (first.price ?? 0);
      return second.createdAt.localeCompare(first.createdAt);
    });

  const cardWidth = Math.max(
    140,
    (width - Spacing.four * 2 - Spacing.three) / 2,
  );

  const toggleFilter = (filter: string) => {
    setSelectedFilters((current) =>
      current.includes(filter)
        ? current.filter((item) => item !== filter)
        : [...current, filter],
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <LoadingState label="Loading your wardrobe..." />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <ErrorState
          description={error}
          action={
            <SecondaryButton
              label="Try again"
              onPress={() => {
                setError(null);
                setIsLoading(true);
                getWardrobeItems()
                  .then(setItems)
                  .catch(() => setError("We could not load your wardrobe."))
                  .finally(() => setIsLoading(false));
              }}
            />
          }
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
        data={filteredItems}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + Spacing.nine },
        ]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <WardrobeCard
            item={item}
            width={cardWidth}
            onPress={() =>
              router.push({
                pathname: "/wardrobe/[id]",
                params: { id: item.id },
              })
            }
          />
        )}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <View style={styles.titleRow}>
              <View>
                <AppText variant="caption" tone="secondary">
                  YOUR COLLECTION
                </AppText>
                <AppText variant="display">My Wardrobe</AppText>
              </View>
              <PrimaryButton
                label="Add item"
                onPress={() => router.push("/wardrobe/add")}
              />
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search item name or brand"
              placeholderTextColor={theme.textMuted}
              accessibilityLabel="Search item name or brand"
              style={[
                styles.searchInput,
                {
                  color: theme.text,
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}
            />
            <View style={styles.chipRow}>
              {categories.map((option) => (
                <FilterChip
                  key={option}
                  label={option}
                  selected={category === option}
                  onPress={() => setCategory(option)}
                />
              ))}
            </View>
            <View style={styles.controlRow}>
              <SecondaryButton
                label={`Filters${selectedFilters.length ? ` (${selectedFilters.length})` : ""}`}
                onPress={() => setShowFilters((value) => !value)}
              />
              <SecondaryButton
                label="Sort"
                onPress={() => setShowSort((value) => !value)}
              />
            </View>
            {showFilters && (
              <View
                style={[
                  styles.controlPanel,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <AppText variant="title">Filter by</AppText>
                {filterGroups.map((group) => (
                  <View key={group.key} style={styles.filterGroup}>
                    <AppText tone="secondary" variant="caption">
                      {group.label}
                    </AppText>
                    <View style={styles.chipRow}>
                      {group.values.map((value) => {
                        const filter = `${group.key}:${value}`;
                        return (
                          <FilterChip
                            key={filter}
                            label={value}
                            selected={selectedFilters.includes(filter)}
                            onPress={() => toggleFilter(filter)}
                          />
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            )}
            {showSort && (
              <View
                style={[
                  styles.controlPanel,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <AppText variant="title">Sort by</AppText>
                <View style={styles.chipRow}>
                  {sortOptions.map((option) => (
                    <FilterChip
                      key={option.value}
                      label={option.label}
                      selected={sort === option.value}
                      onPress={() => {
                        setSort(option.value);
                        setShowSort(false);
                      }}
                    />
                  ))}
                </View>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            {items.length === 0 ? (
              <EmptyState
                title="Your wardrobe is ready for its first piece"
                description="Add something you own to start building a wardrobe you can actually use."
                action={
                  <PrimaryButton
                    label="Add your first item"
                    onPress={() => router.push("/wardrobe/add")}
                  />
                }
              />
            ) : (
              <EmptyState
                title="No pieces match"
                description="Try a different search or clear one of your filters."
                action={
                  <SecondaryButton
                    label="Clear search and filters"
                    onPress={() => {
                      setQuery("");
                      setCategory("All");
                      setSelectedFilters([]);
                    }}
                  />
                }
              />
            )}
          </View>
        }
      />
    </View>
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, selected }}
      onPress={onPress}
      style={[
        styles.filterChip,
        {
          backgroundColor: selected
            ? theme.accentSoft
            : theme.backgroundElement,
          borderColor: selected ? theme.accent : "transparent",
        },
      ]}
    >
      <AppText tone={selected ? "accent" : "secondary"} variant="caption">
        {label}
      </AppText>
    </Pressable>
  );
}

function WardrobeCard({
  item,
  width,
  onPress,
}: {
  item: WardrobeItem;
  width: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.name}, ${item.category}, worn ${item.wearCount} times`}
      onPress={onPress}
      style={[styles.card, { width, backgroundColor: theme.card }]}
    >
      <View style={[styles.image, { backgroundColor: item.imageColor }]}>
        {item.imageUri ? (
          <Image
            source={{ uri: item.imageUri }}
            contentFit="contain"
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <AppText style={{ color: "#5A4742" }} variant="title">
            {item.imageLabel}
          </AppText>
        )}
      </View>
      <View style={styles.cardCopy}>
        <AppText variant="title" numberOfLines={1}>
          {item.name}
        </AppText>
        <AppText tone="secondary" variant="caption">
          {item.category}
        </AppText>
        <AppText tone="muted" variant="caption">
          Worn {item.wearCount} times
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: { paddingHorizontal: Spacing.four, gap: Spacing.three },
  headerContent: { gap: Spacing.four, paddingBottom: Spacing.three },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.three,
  },
  searchInput: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.four,
    fontSize: 16,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  filterChip: {
    minHeight: 44,
    borderRadius: Radius.pill,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    alignItems: "center",
    justifyContent: "center",
  },
  controlRow: { flexDirection: "row", gap: Spacing.three },
  controlPanel: {
    borderWidth: 1,
    borderRadius: Radius.medium,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  filterGroup: { gap: Spacing.two },
  column: { gap: Spacing.three },
  card: { borderRadius: Radius.large, overflow: "hidden", ...Shadows.card },
  image: { aspectRatio: 0.86, alignItems: "center", justifyContent: "center" },
  cardCopy: { padding: Spacing.three, gap: Spacing.one },
  emptyContainer: { paddingTop: Spacing.six },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.four,
  },
});
