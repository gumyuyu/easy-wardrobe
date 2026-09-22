import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";

import {
    AppText,
    ErrorState,
    LoadingState,
    ScreenContainer,
    SecondaryButton,
} from "@/components/ui/design-system";
import { getOutfit, type Outfit } from "@/data/outfit-data";

export default function OutfitDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [outfit, setOutfit] = useState<Outfit | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (id)
      getOutfit(id)
        .then((value) => setOutfit(value ?? null))
        .finally(() => setLoading(false));
    else setLoading(false);
  }, [id]);
  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Loading outfit..." />
      </ScreenContainer>
    );
  if (!outfit)
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState
          description="This outfit could not be found."
          action={
            <SecondaryButton
              label="Back to outfits"
              onPress={() => router.replace("/(tabs)/outfits")}
            />
          }
        />
      </ScreenContainer>
    );
  return (
    <ScreenContainer>
      <AppText variant="display">{outfit.name}</AppText>
      <AppText tone="secondary">
        {outfit.occasion} · {outfit.season}
      </AppText>
      <AppText>{outfit.notes || "No notes added."}</AppText>
      <AppText tone="secondary">{outfit.itemIds.length} wardrobe items</AppText>
      <SecondaryButton label="Back to outfits" onPress={() => router.back()} />
    </ScreenContainer>
  );
}
