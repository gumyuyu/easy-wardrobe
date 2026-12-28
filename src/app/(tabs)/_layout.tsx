import { Tabs } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useColorScheme, type ColorValue } from "react-native";

import { Colors } from "@/constants/theme";

const tabIcons = {
  home: { ios: "house.fill", android: "home", web: "home" },
  wardrobe: { ios: "hanger", android: "checkroom", web: "checkroom" },
  outfits: { ios: "tshirt.fill", android: "apparel", web: "apparel" },
  calendar: {
    ios: "calendar",
    android: "calendar_month",
    web: "calendar_month",
  },
  profile: { ios: "person.fill", android: "person", web: "person" },
} as const;

function TabIcon({
  name,
  color,
  size,
}: {
  name: keyof typeof tabIcons;
  color: ColorValue;
  size: number;
}) {
  return <SymbolView name={tabIcons[name]} tintColor={color} size={size} />;
}

export default function TabsLayout() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme === "dark" ? "dark" : "light"];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: (props) => <TabIcon name="home" {...props} />,
        }}
      />
      <Tabs.Screen
        name="wardrobe"
        options={{
          title: "Wardrobe",
          tabBarIcon: (props) => <TabIcon name="wardrobe" {...props} />,
        }}
      />
      <Tabs.Screen
        name="outfits"
        options={{
          title: "Outfits",
          tabBarIcon: (props) => <TabIcon name="outfits" {...props} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: "Calendar",
          tabBarIcon: (props) => <TabIcon name="calendar" {...props} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: (props) => <TabIcon name="profile" {...props} />,
        }}
      />
    </Tabs>
  );
}
