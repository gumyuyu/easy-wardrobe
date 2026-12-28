import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import {
    AppText,
    EmptyState,
    ErrorState,
    ItemCard,
    LoadingState,
    PrimaryButton,
    ScreenContainer,
    SecondaryButton,
    SectionHeader,
} from "@/components/ui/design-system";
import { Radius, Spacing } from "@/constants/theme";
import { getHomeData, type HomeData } from "@/data/home-data";
import { useTheme } from "@/hooks/use-theme";
import { toLocalDateString } from "@/utils/local-date";

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const today = new Date();
  const [homeData, setHomeData] = useState<HomeData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadHomeData = () => {
    setError(null);
    setHomeData(null);
    getHomeData()
      .then(setHomeData)
      .catch(() => setError("We could not load your wardrobe summary."));
  };

  useEffect(() => {
    loadHomeData();
  }, []);

  if (error)
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState
          description={error}
          action={<SecondaryButton label="Try again" onPress={loadHomeData} />}
        />
      </ScreenContainer>
    );
  if (!homeData)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState />
      </ScreenContainer>
    );

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View>
          <AppText tone="secondary" variant="caption">
            {today.toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            }).toUpperCase()}
          </AppText>
          <AppText variant="display">
            Good {today.getHours() < 12 ? "morning" : today.getHours() < 18 ? "afternoon" : "evening"}.
          </AppText>
        </View>
        <View
          accessible
          accessibilityLabel="Your profile"
          style={[styles.avatar, { backgroundColor: theme.accentSoft }]}
        >
          <AppText tone="accent" variant="title">
            Y
          </AppText>
        </View>
      </View>

      <View
        style={[styles.summaryRow, { backgroundColor: theme.warningSoft }]}
        accessibilityLabel={`${homeData.summary.itemCount} items, ${homeData.summary.outfitCount} outfits, ${homeData.summary.reminderCount} upcoming reminders`}
      >
        <SummaryStat value={homeData.summary.itemCount} label="Items" />
        <SummaryStat value={homeData.summary.outfitCount} label="Outfits" />
        <SummaryStat value={homeData.summary.reminderCount} label="Reminders" />
      </View>

      <SectionHeader title="Today's outfit" />
      <View style={[styles.outfitCard, { backgroundColor: theme.surface }]}>
        {homeData.todayOutfit ? (
          <View style={styles.todayOutfit}>
            <AppText variant="title">{homeData.todayOutfit.title}</AppText>
            <AppText tone="secondary">
              {homeData.todayOutfit.occasion} · {homeData.todayOutfit.itemCount} {homeData.todayOutfit.itemCount === 1 ? "item" : "items"}
            </AppText>
            <SecondaryButton
              label="View today’s outfit"
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/calendar",
                  params: { date: toLocalDateString(today) },
                })
              }
            />
          </View>
        ) : (
          <EmptyState
            title="Nothing recorded yet"
            description="Capture what you wear today to build your outfit history."
            action={
              <SecondaryButton
                label="Record OOTD"
                onPress={() => router.push("/record-ootd")}
              />
            }
          />
        )}
      </View>

      <View style={styles.quickActions}>
        <PrimaryButton
          label="Add item"
          onPress={() => router.push("/add-item")}
        />
        <SecondaryButton
          label="Create outfit"
          onPress={() => router.push("/outfit-builder")}
        />
      </View>

      <SectionHeader
        title="Items to review"
        actionLabel="View wardrobe"
        onAction={() => router.push("/(tabs)/wardrobe")}
      />
      {homeData.itemsToReview.length === 0 ? (
        <EmptyState
          title="All caught up"
          description="Every item has a recent wear record."
        />
      ) : (
        homeData.itemsToReview.map((item) => (
          <ItemCard
            key={item.id}
            title={item.title}
            category={`${item.category} - ${item.lastWorn}`}
            tags={item.tags}
            onPress={() =>
              router.push({
                pathname: "/wardrobe/[id]",
                params: { id: item.id },
              })
            }
          />
        ))
      )}

      <SectionHeader title="Upcoming reminders" />
      {homeData.upcomingReminders.length === 0 ? (
        <EmptyState
          title="No reminders yet"
          description="Makeup reminders will appear here when you add them."
        />
      ) : (
        homeData.upcomingReminders.map((reminder) => (
          <SecondaryButton
            key={reminder.id}
            label={`${reminder.title} - ${reminder.dueLabel}`}
            onPress={() =>
              router.push({
                pathname: "/reminder-details",
                params: { reminderId: reminder.id, itemId: reminder.itemId },
              })
            }
          />
        ))
      )}
    </ScreenContainer>
  );
}

function SummaryStat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.summaryStat}>
      <AppText variant="heading">{value}</AppText>
      <AppText tone="secondary" variant="caption">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: Spacing.four,
    borderRadius: Radius.large,
  },
  summaryStat: { flex: 1, alignItems: "center", gap: Spacing.one },
  outfitCard: { borderRadius: Radius.large },
  todayOutfit: { padding: Spacing.four, gap: Spacing.two },
  quickActions: { gap: Spacing.three },
});
