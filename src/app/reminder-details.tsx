import { useLocalSearchParams } from "expo-router";

import { PlaceholderScreen } from "@/components/placeholder-screen";

export default function ReminderDetailsScreen() {
  const { reminderId } = useLocalSearchParams<{ reminderId?: string }>();
  return (
    <PlaceholderScreen
      title="Reminder details"
      description={`Details for ${reminderId ?? "this reminder"} will appear here.`}
    />
  );
}
