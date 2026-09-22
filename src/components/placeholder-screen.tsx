import { useRouter } from "expo-router";

import {
    AppText,
    ScreenContainer,
    SecondaryButton,
} from "@/components/ui/design-system";

export function PlaceholderScreen({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const router = useRouter();

  return (
    <ScreenContainer>
      <AppText variant="display">{title}</AppText>
      <AppText tone="secondary">{description}</AppText>
      <SecondaryButton label="Go back" onPress={() => router.back()} />
    </ScreenContainer>
  );
}
