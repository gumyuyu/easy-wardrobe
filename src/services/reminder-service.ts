import type { WardrobeItem } from "@/data/wardrobe-data";
import { parseLocalDate, toLocalDateString } from "@/utils/local-date";

export function getReminderDate(item: WardrobeItem): string | undefined {
  if (item.manufacturerExpiryDate) return item.manufacturerExpiryDate;
  if (!item.openedDate || !item.periodAfterOpening) return undefined;

  const months = Number(item.periodAfterOpening.match(/\d+/)?.[0]);
  if (!Number.isFinite(months)) return undefined;
  const opened = parseLocalDate(item.openedDate);
  return toLocalDateString(
    new Date(opened.getFullYear(), opened.getMonth() + months, opened.getDate()),
  );
}

export function getReminderDueLabel(
  dueDate: string,
  today = toLocalDateString(),
): string {
  const difference = Math.round(
    (parseLocalDate(dueDate).getTime() - parseLocalDate(today).getTime()) /
      86_400_000,
  );
  if (difference < 0) return `Overdue by ${Math.abs(difference)} days`;
  if (difference === 0) return "Due today";
  if (difference === 1) return "Due tomorrow";
  return `Due in ${difference} days`;
}

export function isReminderSnoozed(
  item: WardrobeItem,
  today = toLocalDateString(),
): boolean {
  return Boolean(
    item.reminderSnoozedUntil && item.reminderSnoozedUntil > today,
  );
}

export function getSnoozeDate(
  days = 7,
  from = new Date(),
): string {
  return toLocalDateString(
    new Date(from.getFullYear(), from.getMonth(), from.getDate() + days),
  );
}
