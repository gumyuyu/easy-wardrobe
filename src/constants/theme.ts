import "@/global.css";

import { Platform } from "react-native";

export const Palette = {
  blueSlate: "#5A4742",
  coolSteel: "#B88F83",
  celadon: "#B8C7B1",
  dustGrey: "#F2E4D8",
  petalFrost: "#FFF7F2",
} as const;

export const Colors = {
  light: {
    background: Palette.dustGrey,
    surface: Palette.petalFrost,
    card: Palette.petalFrost,
    backgroundElement: Palette.coolSteel,
    backgroundSelected: Palette.celadon,
    text: Palette.blueSlate,
    textSecondary: Palette.blueSlate,
    textMuted: Palette.coolSteel,
    border: Palette.coolSteel,
    accent: Palette.blueSlate,
    accentSoft: Palette.petalFrost,
    success: Palette.blueSlate,
    successSoft: Palette.celadon,
    warning: Palette.blueSlate,
    warningSoft: Palette.dustGrey,
    error: Palette.blueSlate,
    errorSoft: Palette.petalFrost,
    onAccent: Palette.petalFrost,
    onAccentMuted: Palette.dustGrey,
  },
  dark: {
    background: Palette.blueSlate,
    surface: Palette.coolSteel,
    card: Palette.blueSlate,
    backgroundElement: Palette.coolSteel,
    backgroundSelected: Palette.celadon,
    text: Palette.petalFrost,
    textSecondary: Palette.dustGrey,
    textMuted: Palette.coolSteel,
    border: Palette.coolSteel,
    accent: Palette.petalFrost,
    accentSoft: Palette.dustGrey,
    success: Palette.celadon,
    successSoft: Palette.blueSlate,
    warning: Palette.dustGrey,
    warningSoft: Palette.blueSlate,
    error: Palette.petalFrost,
    errorSoft: Palette.dustGrey,
    onAccent: Palette.blueSlate,
    onAccentMuted: Palette.blueSlate,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 20,
  six: 24,
  seven: 32,
  eight: 40,
  nine: 48,
} as const;

export const Radius = {
  small: 8,
  medium: 14,
  large: 20,
  pill: 999,
} as const;

export const Typography = {
  display: { fontSize: 32, lineHeight: 38, fontWeight: "700" as const },
  heading: { fontSize: 24, lineHeight: 30, fontWeight: "700" as const },
  title: { fontSize: 18, lineHeight: 24, fontWeight: "700" as const },
  body: { fontSize: 16, lineHeight: 24, fontWeight: "400" as const },
  bodyMedium: { fontSize: 16, lineHeight: 24, fontWeight: "600" as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: "500" as const },
  button: { fontSize: 15, lineHeight: 20, fontWeight: "700" as const },
} as const;

export const Shadows = {
  card: {
    shadowColor: Palette.blueSlate,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  floating: {
    shadowColor: Palette.blueSlate,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
} as const;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
