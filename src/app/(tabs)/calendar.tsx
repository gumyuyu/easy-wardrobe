import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import {
    AppText,
    EmptyState,
    ErrorState,
    ItemCard,
    LoadingState,
    PrimaryButton,
    ScreenContainer,
    SecondaryButton,
} from "@/components/ui/design-system";
import { Radius, Spacing } from "@/constants/theme";
import {
    deleteOotdEntry,
    getOotdEntries,
    getOotdEntry,
    type OotdEntry,
} from "@/data/ootd-data";
import { getWardrobeItem, type WardrobeItem } from "@/data/wardrobe-data";
import { useTheme } from "@/hooks/use-theme";
import {
    formatLocalDate,
    parseLocalDate,
    toLocalDateString,
} from "@/utils/local-date";

const weekDays = ["M", "T", "W", "T", "F", "S", "S"];

export default function CalendarScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string }>();
  const theme = useTheme();
  const today = toLocalDateString();
  const [month, setMonth] = useState(() => parseLocalDate(today));
  const [selectedDate, setSelectedDate] = useState(params.date ?? today);
  const [entries, setEntries] = useState<OotdEntry[]>([]);
  const [selectedEntry, setSelectedEntry] = useState<OotdEntry>();
  const [entryItems, setEntryItems] = useState<WardrobeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEntries = async () => {
    setLoading(true);
    setError(null);
    try {
      const loaded = await getOotdEntries();
      const entry = await getOotdEntry(selectedDate);
      setEntries(loaded);
      setSelectedEntry(entry);
      setEntryItems(
        (
          await Promise.all(
            (entry?.itemIds ?? []).map((id) => getWardrobeItem(id)),
          )
        ).filter(Boolean) as WardrobeItem[],
      );
    } catch {
      setError("We could not load your outfit calendar.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEntries();
  }, [selectedDate]);
  useEffect(() => {
    if (params.date) selectDate(params.date);
  }, [params.date]);

  const days = useMemo(() => getMonthDays(month), [month]);
  const entryDates = new Set(entries.map((entry) => entry.date));
  const selectDate = (date: string) => {
    setSelectedDate(date);
    setMonth(parseLocalDate(date));
  };
  const confirmDelete = () => {
    if (!selectedEntry) return;
    Alert.alert(
      "Delete OOTD entry?",
      "This removes the outfit record for this date. Your wardrobe items will stay saved.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete entry",
          style: "destructive",
          onPress: async () => {
            await deleteOotdEntry(selectedEntry.id);
            await loadEntries();
          },
        },
      ],
    );
  };

  if (loading && !entries.length)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Loading your outfit calendar..." />
      </ScreenContainer>
    );
  if (error)
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState
          description={error}
          action={<SecondaryButton label="Try again" onPress={loadEntries} />}
        />
      </ScreenContainer>
    );

  return (
    <ScreenContainer>
      <View style={styles.titleRow}>
        <View>
          <AppText tone="accent" variant="caption">
            WEAR HISTORY
          </AppText>
          <AppText variant="display">Calendar</AppText>
        </View>
        <PrimaryButton
          label="Add OOTD"
          onPress={() =>
            router.push({
              pathname: "/calendar/add-ootd",
              params: { date: selectedDate },
            })
          }
        />
      </View>
      <View style={[styles.calendar, { backgroundColor: theme.surface }]}>
        <View style={styles.monthHeader}>
          <Pressable
            accessibilityLabel="Previous month"
            onPress={() =>
              setMonth(
                (current) =>
                  new Date(current.getFullYear(), current.getMonth() - 1, 1),
              )
            }
          >
            <AppText variant="heading">‹</AppText>
          </Pressable>
          <AppText variant="title">
            {month.toLocaleDateString(undefined, {
              month: "long",
              year: "numeric",
            })}
          </AppText>
          <Pressable
            accessibilityLabel="Next month"
            onPress={() =>
              setMonth(
                (current) =>
                  new Date(current.getFullYear(), current.getMonth() + 1, 1),
              )
            }
          >
            <AppText variant="heading">›</AppText>
          </Pressable>
        </View>
        <View style={styles.weekRow}>
          {weekDays.map((day, index) => (
            <AppText
              key={`${day}-${index}`}
              tone="muted"
              variant="caption"
              style={styles.weekDay}
            >
              {day}
            </AppText>
          ))}
        </View>
        <View style={styles.grid}>
          {days.map((date, index) => {
            const marked = date ? entryDates.has(date) : false;
            return (
              <Pressable
                key={date ?? `empty-${index}`}
                disabled={!date}
                accessibilityRole="button"
                accessibilityLabel={
                  date
                    ? `${formatLocalDate(date)}${marked ? ", outfit recorded" : ""}`
                    : undefined
                }
                accessibilityState={{ selected: date === selectedDate }}
                onPress={() => date && selectDate(date)}
                style={[
                  styles.day,
                  date === selectedDate && {
                    backgroundColor: theme.accentSoft,
                  },
                  !date && styles.emptyDay,
                ]}
              >
                <AppText
                  tone={date === selectedDate ? "accent" : "primary"}
                  variant="bodyMedium"
                >
                  {date ? parseLocalDate(date).getDate() : ""}
                </AppText>
                {marked && (
                  <View
                    style={[styles.dot, { backgroundColor: theme.accent }]}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={styles.selectedHeader}>
        <AppText variant="heading">{formatLocalDate(selectedDate)}</AppText>
        {selectedEntry && (
          <AppText tone="success" variant="caption">
            RECORDED
          </AppText>
        )}
      </View>
      {selectedEntry ? (
        <View style={styles.details}>
          <AppText variant="title">{selectedEntry.title}</AppText>
          <AppText tone="secondary">{selectedEntry.occasion}</AppText>
          {entryItems.length ? (
            entryItems.map((item) => (
              <ItemCard
                key={item.id}
                title={item.name}
                category={item.category}
                tags={[`${item.wearCount} wears`]}
              />
            ))
          ) : (
            <EmptyState
              title="No item details"
              description="This entry has no saved wardrobe item relationships."
            />
          )}
          {selectedEntry.imageUri && (
            <AppText tone="secondary">OOTD photo saved</AppText>
          )}
          {selectedEntry.notes && <AppText>{selectedEntry.notes}</AppText>}
          <SecondaryButton
            label="Edit entry"
            onPress={() =>
              router.push({
                pathname: "/calendar/add-ootd",
                params: { date: selectedDate, editId: selectedEntry.id },
              })
            }
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete OOTD entry"
            onPress={confirmDelete}
            style={styles.deleteButton}
          >
            <AppText tone="error" variant="caption">
              Delete entry
            </AppText>
          </Pressable>
        </View>
      ) : (
        <EmptyState
          title="Nothing recorded for this day"
          description="Add what you wore to keep your wardrobe history useful."
          action={
            <PrimaryButton
              label="Add OOTD"
              onPress={() =>
                router.push({
                  pathname: "/calendar/add-ootd",
                  params: { date: selectedDate },
                })
              }
            />
          }
        />
      )}
    </ScreenContainer>
  );
}

function getMonthDays(month: Date): Array<string | null> {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const count = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const offset = (first.getDay() + 6) % 7;
  return [
    ...Array(offset).fill(null),
    ...Array.from({ length: count }, (_, index) =>
      toLocalDateString(
        new Date(month.getFullYear(), month.getMonth(), index + 1),
      ),
    ),
  ];
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.three,
  },
  calendar: {
    borderRadius: Radius.large,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  weekRow: { flexDirection: "row" },
  weekDay: { flex: 1, textAlign: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  day: {
    width: "14.285%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.medium,
    gap: 2,
  },
  emptyDay: { opacity: 0 },
  dot: { width: 5, height: 5, borderRadius: Radius.pill },
  selectedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  details: { gap: Spacing.three },
  deleteButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
