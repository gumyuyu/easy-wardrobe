import { Redirect, useLocalSearchParams } from "expo-router";

export default function EditWardrobeItemRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  if (!id) return <Redirect href="/wardrobe" />;
  return (
    <Redirect href={{ pathname: "/wardrobe/add", params: { editId: id } }} />
  );
}
