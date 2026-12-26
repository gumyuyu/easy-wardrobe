import { useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";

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
    archiveWardrobeItem,
    getWardrobeItem,
    recordWardrobeItemWorn,
    type WardrobeItem,
} from "@/data/wardrobe-data";
import { useTheme } from "@/hooks/use-theme";

export default function WardrobeItemDetailsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [item, setItem] = useState<WardrobeItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isArchiving, setIsArchiving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError("This item link is missing an item ID.");
      setIsLoading(false);
      return;
    }
    getWardrobeItem(id)
      .then((loadedItem) =>
        loadedItem
          ? setItem(loadedItem)
          : setError("This wardrobe item could not be found."),
      )
      .catch(() => setError("We could not load this wardrobe item."))
      .finally(() => setIsLoading(false));
  }, [id]);

  const goBackToWardrobe = () => router.replace("/wardrobe");

  const recordWorn = async () => {
    if (!item) return;
    try {
      setItem(await recordWardrobeItemWorn(item.id));
    } catch {
      setError("We could not record this item as worn.");
    }
  };

  const archiveItem = async () => {
    if (!item) return;
    setIsArchiving(true);
    setError(null);
    try {
      await archiveWardrobeItem(item.id);
      goBackToWardrobe();
    } catch {
      setIsArchiving(false);
      setError("We could not archive this item.");
    }
  };

  const confirmArchive = () => {
    if (!item || isArchiving) return;
    const message =
      "It will leave your active wardrobe, but it will not be deleted permanently.";

    if (Platform.OS === "web") {
      if (globalThis.confirm(`Archive this item?\n\n${message}`)) {
        void archiveItem();
      }
      return;
    }

    Alert.alert("Archive this item?", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Archive item", style: "destructive", onPress: archiveItem },
    ]);
  };

  if (isLoading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Loading item details..." />
      </ScreenContainer>
    );
  if (error || !item)
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState
          description={error ?? "This wardrobe item could not be found."}
          action={
            <SecondaryButton
              label="Back to wardrobe"
              onPress={goBackToWardrobe}
            />
          }
        />
      </ScreenContainer>
    );

  const costPerWear =
    item.price && item.wearCount > 0
      ? `${item.currency ?? ""} ${(item.price / item.wearCount).toFixed(2)}`
      : "Not available yet";
  const estimatedReminderDate = getEstimatedReminderDate(item);

  return (
    <ScreenContainer>
      <View style={[styles.image, { backgroundColor: item.imageColor }]}>
        {item.imageUri ? (
          <Image
            source={{ uri: item.imageUri }}
            contentFit="contain"
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <AppText style={{ color: theme.text }} variant="heading">
            {item.imageLabel}
          </AppText>
        )}
      </View>
      <View style={styles.titleBlock}>
        <AppText tone="accent" variant="caption">
          {item.mainType.toUpperCase()} / {item.category.toUpperCase()}
        </AppText>
        <AppText variant="display">{item.name}</AppText>
        <AppText tone="secondary">{item.brand || "Brand not added"}</AppText>
      </View>
      <View style={[styles.details, { backgroundColor: theme.surface }]}>
        <Detail
          label="Tags"
          value={item.tags.length ? item.tags.join("  -  ") : "No tags added"}
        />
        <Detail label="Colour" value={item.colour} />
        <Detail label="Season" value={item.season} />
        <Detail label="Occasion" value={item.occasion} />
        <Detail
          label="Price"
          value={
            item.price !== undefined
              ? `${item.currency ?? ""} ${item.price}`
              : "Not added"
          }
        />
        <Detail
          label="Recorded wear count"
          value={`${item.wearCount} ${item.wearCount === 1 ? "time" : "times"}`}
        />
        <Detail
          label="Last worn"
          value={item.lastWorn ? formatDate(item.lastWorn) : "Not recorded yet"}
        />
        <Detail label="Approximate cost per wear" value={costPerWear} />
        {item.productUrl && (
          <Detail label="Source link" value={item.productUrl} />
        )}
        {item.notes && <Detail label="Notes" value={item.notes} />}
      </View>
      {item.mainType === "makeup" && (
        <View
          style={[styles.makeupBox, { backgroundColor: theme.warningSoft }]}
        >
          <AppText variant="title">Makeup care</AppText>
          <Detail
            label="Opened date"
            value={
              item.openedDate ? formatDate(item.openedDate) : "Not entered"
            }
          />
          <Detail
            label="Manufacturer expiry"
            value={
              item.manufacturerExpiryDate
                ? formatDate(item.manufacturerExpiryDate)
                : "Not entered"
            }
          />
          <Detail
            label="Estimated reminder date"
            value={estimatedReminderDate ?? "Not available"}
          />
          <AppText tone="secondary" variant="caption">
            Reference only. Reminder dates are estimates and do not replace the
            manufacturer&apos;s guidance.
          </AppText>
        </View>
      )}
      <View style={styles.actions}>
        <PrimaryButton
          label="Edit item"
          onPress={() =>
            router.push({
              pathname: "/wardrobe/edit/[id]",
              params: { id: item.id },
            })
          }
        />
        <SecondaryButton
          label="Add to outfit"
          onPress={() =>
            router.push({
              pathname: "/outfit-builder",
              params: { itemId: item.id },
            })
          }
        />
        <SecondaryButton label="Record as worn" onPress={recordWorn} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Archive item"
          accessibilityState={{ disabled: isArchiving }}
          onPress={confirmArchive}
          disabled={isArchiving}
          style={[styles.archiveButton, isArchiving && styles.disabledAction]}
        >
          <AppText tone="error" variant="caption">
            {isArchiving ? "Archiving..." : "Archive item"}
          </AppText>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <AppText tone="secondary" variant="caption">
        {label}
      </AppText>
      <AppText>{value}</AppText>
    </View>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function getEstimatedReminderDate(item: WardrobeItem) {
  if (item.manufacturerExpiryDate)
    return formatDate(item.manufacturerExpiryDate);
  if (!item.openedDate || !item.periodAfterOpening) return undefined;
  const months = Number(item.periodAfterOpening.match(/\d+/)?.[0]);
  if (!months) return undefined;
  const date = new Date(item.openedDate);
  date.setMonth(date.getMonth() + months);
  return formatDate(date.toISOString());
}

const styles = StyleSheet.create({
  image: {
    height: 260,
    borderRadius: Radius.large,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  titleBlock: { gap: Spacing.one },
  details: {
    borderRadius: Radius.large,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  makeupBox: {
    borderRadius: Radius.large,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  detail: { gap: Spacing.one },
  actions: { gap: Spacing.three },
  archiveButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  disabledAction: { opacity: 0.5 },
});
