import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack
        initialRouteName="onboarding"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="wardrobe" />
        <Stack.Screen name="add-item" />
        <Stack.Screen name="outfit-builder" />
        <Stack.Screen name="outfits" />
        <Stack.Screen name="calendar" />
        <Stack.Screen name="record-ootd" />
        <Stack.Screen name="item-details" />
        <Stack.Screen name="reminder-details" />
      </Stack>
    </ThemeProvider>
  );
}
