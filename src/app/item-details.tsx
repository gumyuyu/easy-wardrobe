import { useLocalSearchParams } from "expo-router";

import { PlaceholderScreen } from "@/components/placeholder-screen";

export default function ItemDetailsScreen() {
  const { itemId } = useLocalSearchParams<{ itemId?: string }>();
  return (
    <PlaceholderScreen
      title="Item details"
      description={`Details for ${itemId ?? "this item"} will appear here.`}
    />
  );
}
