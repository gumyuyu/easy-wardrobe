import { Redirect, useLocalSearchParams } from "expo-router";

export default function ItemDetailsRoute() {
  const { itemId } = useLocalSearchParams<{ itemId?: string }>();
  if (!itemId) return <Redirect href="/wardrobe" />;
  return <Redirect href={{ pathname: "/wardrobe/[id]", params: { id: itemId } }} />;
}
