import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import {
    AppText,
    PrimaryButton,
    ScreenContainer,
    SecondaryButton
} from "@/components/ui/design-system";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export default function AddLinkScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [url, setUrl] = useState("");
  const [retailer, setRetailer] = useState("");
  const [error, setError] = useState<string | null>(null);

  const saveLink = () => {
    const trimmedUrl = url.trim();
    if (!/^https?:\/\/[^\s]+$/i.test(trimmedUrl)) {
      setError("Enter a valid product URL starting with http:// or https://.");
      return;
    }
    setError(null);
    router.push({
      pathname: "/wardrobe/add",
      params: { productUrl: trimmedUrl, retailer: retailer.trim() },
    });
  };

  return (
    <ScreenContainer>
      <AppText tone="accent" variant="caption">
        ADD FROM A LINK
      </AppText>
      <AppText variant="display">Save a product link</AppText>
      <AppText tone="secondary">
        We will keep the original URL with your item. Automatic product
        extraction may be added in a future version, but you can complete the
        details manually now.
      </AppText>
      <View style={styles.form}>
        <FieldLabel label="Product-page URL" required />
        <TextInput
          value={url}
          onChangeText={setUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="https://example.com/product"
          placeholderTextColor={theme.textMuted}
          accessibilityLabel="Product-page URL"
          style={[
            styles.input,
            {
              color: theme.text,
              backgroundColor: theme.surface,
              borderColor: error ? theme.error : theme.border,
            },
          ]}
        />
        {error && (
          <AppText tone="error" accessibilityRole="alert">
            {error}
          </AppText>
        )}
        <FieldLabel label="Retailer (optional)" />
        <TextInput
          value={retailer}
          onChangeText={setRetailer}
          placeholder="e.g. Common Thread"
          placeholderTextColor={theme.textMuted}
          accessibilityLabel="Retailer optional"
          style={[
            styles.input,
            {
              color: theme.text,
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        />
      </View>
      <PrimaryButton label="Save Link and Continue" onPress={saveLink} />
      <SecondaryButton label="Cancel" onPress={() => router.back()} />
    </ScreenContainer>
  );
}

function FieldLabel({
  label,
  required = false,
}: {
  label: string;
  required?: boolean;
}) {
  return (
    <AppText variant="bodyMedium">
      {label}
      {required ? " *" : ""}
    </AppText>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.two },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.four,
    fontSize: 16,
  },
});
