import { getOotdEntry } from "@/data/ootd-data";
import { getOutfits } from "@/data/outfit-data";
import { getWardrobeItems, type WardrobeItem } from "@/data/wardrobe-data";
import {
  getReminderDate,
  getReminderDueLabel,
  isReminderSnoozed,
} from "@/services/reminder-service";
import { getWardrobePreferences } from "@/services/preferences-service";
import { parseLocalDate, toLocalDateString } from "@/utils/local-date";

export type HomeItem = {
  id: string;
  title: string;
  category: string;
  tags: string[];
  lastWorn?: string;
};

export type HomeReminder = {
  id: string;
  itemId: string;
  title: string;
  detail: string;
  dueDate: string;
  dueLabel: string;
};

export type HomeTodayOutfit = {
  title: string;
  occasion: string;
  itemCount: number;
};

export type HomeData = {
  summary: {
    itemCount: number;
    outfitCount: number;
    reminderCount: number;
  };
  todayOutfit?: HomeTodayOutfit;
  itemsToReview: HomeItem[];
  upcomingReminders: HomeReminder[];
};

const REVIEW_AFTER_DAYS = 21;

export async function getHomeData(): Promise<HomeData> {
  const today = toLocalDateString();
  const [items, outfits, todayEntry, preferences] = await Promise.all([
    getWardrobeItems(),
    getOutfits(),
    getOotdEntry(today),
    getWardrobePreferences(),
  ]);

  const itemsToReview = items
    .filter((item) => shouldReview(item, today))
    .sort((left, right) => reviewAge(right, today) - reviewAge(left, today))
    .slice(0, 3)
    .map((item) => ({
      id: item.id,
      title: item.name,
      category: item.subcategory || item.category,
      tags: item.tags,
      lastWorn: item.lastWorn
        ? `Not worn in ${reviewAge(item, today)} days`
        : "Not worn yet",
    }));

  const upcomingReminders = preferences.makeupRemindersEnabled
    ? items
        .filter((item) => item.mainType === "makeup" && item.reminderEnabled)
        .filter((item) => !isReminderSnoozed(item, today))
        .map((item) => buildReminder(item, today))
        .filter((reminder): reminder is HomeReminder => reminder !== null)
        .sort((left, right) => left.dueDate.localeCompare(right.dueDate))
    : [];

  return {
    summary: {
      itemCount: items.length,
      outfitCount: outfits.length,
      reminderCount: upcomingReminders.length,
    },
    todayOutfit: todayEntry
      ? {
          title: todayEntry.title,
          occasion: todayEntry.occasion,
          itemCount: todayEntry.itemIds.length,
        }
      : undefined,
    itemsToReview,
    upcomingReminders,
  };
}

function shouldReview(item: WardrobeItem, today: string): boolean {
  return !item.lastWorn || reviewAge(item, today) >= REVIEW_AFTER_DAYS;
}

function reviewAge(item: WardrobeItem, today: string): number {
  if (!item.lastWorn) return Number.MAX_SAFE_INTEGER;
  return Math.max(
    0,
    Math.floor(
      (parseLocalDate(today).getTime() - parseLocalDate(item.lastWorn).getTime()) /
        86_400_000,
    ),
  );
}

function buildReminder(item: WardrobeItem, today: string): HomeReminder | null {
  const dueDate = getReminderDate(item);
  if (!dueDate) return null;

  return {
    id: `reminder-${item.id}`,
    itemId: item.id,
    title: item.name,
    detail: "Makeup reminder",
    dueDate,
    dueLabel: getReminderDueLabel(dueDate, today),
  };
}
