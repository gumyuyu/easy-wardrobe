import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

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
  getWardrobeItem,
  updateWardrobeItem,
  type WardrobeItem,
} from "@/data/wardrobe-data";
import {
  getReminderDate,
  getReminderDueLabel,
  getSnoozeDate,
  isReminderSnoozed,
} from "@/services/reminder-service";
import { formatLocalDate, toLocalDateString } from "@/utils/local-date";

export default function ReminderDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    reminderId?: string;
    itemId?: string;
  }>();
  const [item, setItem] = useState<WardrobeItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const itemId = params.itemId ?? params.reminderId?.replace(/^reminder-/, "");

  useEffect(() => {
    if (!itemId) {
      setError("This reminder is missing its wardrobe item.");
      setLoading(false);
      return;
    }

    getWardrobeItem(itemId)
      .then((loaded) => {
        if (!loaded) setError("The wardrobe item for this reminder could not be found.");
        else setItem(loaded);
      })
      .catch(() => setError("We could not load this reminder."))
      .finally(() => setLoading(false));
  }, [itemId]);

  const updateReminder = async (updates: Partial<WardrobeItem>, message: string) => {
    if (!item) return;
    setSaving(true);
    setError(null);
    setStatus(null);
    try {
      const updated = await updateWardrobeItem(item.id, updates);
      setItem(updated);
      setStatus(message);
    } catch {
      setError("We could not update this reminder. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Loading reminder..." />
      </ScreenContainer>
    );

  if (error || !item)
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState
          description={error ?? "This reminder is unavailable."}
          action={<SecondaryButton label="Go back" onPress={() => router.back()} />}
        />
      </ScreenContainer>
    );

  const today = toLocalDateString();
  const dueDate = getReminderDate(item);
  const snoozed = isReminderSnoozed(item, today);

  return (
    <ScreenContainer>
      <AppText tone="accent" variant="caption">
        MAKEUP REMINDER
      </AppText>
      <AppText variant="display">{item.name}</AppText>
      <AppText tone="secondary">
        {item.brand || "Unbranded"} · {item.subcategory || item.category}
      </AppText>

      <View style={styles.summary}>
        <View style={[styles.swatch, { backgroundColor: item.imageColor }]}>
          <AppText variant="caption">{item.imageLabel}</AppText>
        </View>
        <View style={styles.summaryCopy}>
          <AppText variant="title">
            {item.reminderEnabled ? "Reminder enabled" : "Reminder disabled"}
          </AppText>
          <AppText tone="secondary" variant="caption">
            {dueDate ? `Recommended date: ${formatLocalDate(dueDate)}` : "Add an expiry or opened date to calculate a reminder."}
          </AppText>
          {dueDate && item.reminderEnabled && !snoozed && (
            <AppText tone="accent" variant="caption">
              {getReminderDueLabel(dueDate, today)}
            </AppText>
          )}
          {snoozed && item.reminderSnoozedUntil && (
            <AppText tone="accent" variant="caption">
              Snoozed until {formatLocalDate(item.reminderSnoozedUntil)}
            </AppText>
          )}
        </View>
      </View>

      <View style={styles.details}>
        <AppText variant="title">Reminder details</AppText>
        <DetailRow label="Colour" value={item.colour} />
        <DetailRow label="Opened" value={item.openedDate ? formatLocalDate(item.openedDate) : "Not recorded"} />
        <DetailRow label="Expiry" value={item.manufacturerExpiryDate ? formatLocalDate(item.manufacturerExpiryDate) : "Not recorded"} />
        <DetailRow label="After opening" value={item.periodAfterOpening || "Not recorded"} />
      </View>

      {status && (
        <AppText tone="success" accessibilityLiveRegion="polite">
          {status}
        </AppText>
      )}
      {error && (
        <AppText tone="error" accessibilityRole="alert">
          {error}
        </AppText>
      )}

      {item.reminderEnabled ? (
        <>
          <PrimaryButton
            label="Snooze for 7 days"
            onPress={() =>
              updateReminder(
                { reminderSnoozedUntil: getSnoozeDate(7) },
                "Reminder snoozed for 7 days.",
              )
            }
            loading={saving}
            disabled={saving}
          />
          {snoozed && (
            <SecondaryButton
              label="Show reminder now"
              onPress={() =>
                updateReminder(
                  { reminderSnoozedUntil: undefined },
                  "Reminder is active again.",
                )
              }
              disabled={saving}
            />
          )}
          <SecondaryButton
            label="Disable reminder"
            onPress={() =>
              updateReminder(
                { reminderEnabled: false, reminderSnoozedUntil: undefined },
                "Reminder disabled for this item.",
              )
            }
            disabled={saving}
          />
        </>
      ) : (
        <PrimaryButton
          label="Enable reminder"
          onPress={() =>
            updateReminder(
              { reminderEnabled: true, reminderSnoozedUntil: undefined },
              "Reminder enabled for this item.",
            )
          }
          loading={saving}
          disabled={saving}
        />
      )}

      <SecondaryButton
        label="View wardrobe item"
        onPress={() =>
          router.push({ pathname: "/wardrobe/[id]", params: { id: item.id } })
        }
        disabled={saving}
      />
      <SecondaryButton label="Back" onPress={() => router.back()} disabled={saving} />
    </ScreenContainer>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <AppText tone="secondary" variant="caption">
        {label}
      </AppText>
      <AppText>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    borderRadius: Radius.large,
    padding: Spacing.four,
    backgroundColor: "#F3EEE8",
  },
  swatch: {
    width: 72,
    height: 72,
    borderRadius: Radius.medium,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryCopy: { flex: 1, gap: Spacing.one },
  details: {
    borderRadius: Radius.large,
    padding: Spacing.four,
    gap: Spacing.three,
    backgroundColor: "#F8F5F1",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.three,
  },
});
