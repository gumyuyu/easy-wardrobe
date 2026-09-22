export type HomeItem = {
  id: string;
  title: string;
  category: string;
  tags: string[];
  lastWorn?: string;
};

export type HomeReminder = {
  id: string;
  title: string;
  detail: string;
  dueLabel: string;
};

export type HomeData = {
  summary: {
    itemCount: number;
    outfitCount: number;
    reminderCount: number;
  };
  itemsToReview: HomeItem[];
  upcomingReminders: HomeReminder[];
};

const homeData: HomeData = {
  summary: {
    itemCount: 24,
    outfitCount: 6,
    reminderCount: 2,
  },
  itemsToReview: [],
  upcomingReminders: [],
};

export const itemsToReview: HomeItem[] = [
  {
    id: "everyday-knit",
    title: "Everyday knit",
    category: "Tops",
    tags: ["Neutral", "Casual"],
    lastWorn: "Not worn in 21 days",
  },
  {
    id: "linen-trousers",
    title: "Linen trousers",
    category: "Bottoms",
    tags: ["Lightweight", "Relaxed"],
    lastWorn: "Not worn in 34 days",
  },
];

export const upcomingReminders: HomeReminder[] = [
  {
    id: "mascara-refresh",
    title: "Mascara refresh",
    detail: "Makeup reminder",
    dueLabel: "Due tomorrow",
  },
  {
    id: "spf-check",
    title: "SPF check",
    detail: "Makeup reminder",
    dueLabel: "Due Friday",
  },
];

homeData.itemsToReview = itemsToReview;
homeData.upcomingReminders = upcomingReminders;

export async function getHomeData(): Promise<HomeData> {
  return homeData;
}
