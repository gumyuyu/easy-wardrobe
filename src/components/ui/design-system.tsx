import { Image, type ImageSource } from "expo-image";
import type { PropsWithChildren, ReactNode } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type PressableProps,
    type ScrollViewProps,
    type StyleProp,
    type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
    Colors,
    MaxContentWidth,
    Radius,
    Shadows,
    Spacing,
    Typography,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type AppTextTone =
  | "primary"
  | "secondary"
  | "muted"
  | "accent"
  | "success"
  | "error";
type AppTextVariant = keyof typeof Typography;

export function AppText({
  children,
  style,
  tone = "primary",
  variant = "body",
  ...props
}: React.ComponentProps<typeof Text> & {
  tone?: AppTextTone;
  variant?: AppTextVariant;
}) {
  const theme = useTheme();

  return (
    <Text
      {...props}
      style={[Typography[variant], { color: theme[toneColorMap[tone]] }, style]}
    >
      {children}
    </Text>
  );
}

const toneColorMap: Record<AppTextTone, keyof typeof Colors.light> = {
  primary: "text",
  secondary: "textSecondary",
  muted: "textMuted",
  accent: "accent",
  success: "success",
  error: "error",
};

export function ScreenContainer({
  children,
  contentContainerStyle,
  scrollable = true,
  style,
  ...props
}: PropsWithChildren<ScrollViewProps> & { scrollable?: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const contentStyle: StyleProp<ViewStyle> = [
    styles.screenContent,
    {
      paddingTop: insets.top + Spacing.four,
      paddingBottom: insets.bottom + BottomContentInset,
    },
    contentContainerStyle,
  ];

  if (!scrollable) {
    return (
      <View
        style={[styles.screen, { backgroundColor: theme.background }, style]}
      >
        <View style={contentStyle}>{children}</View>
      </View>
    );
  }

  return (
    <ScrollView
      {...props}
      style={[styles.screen, { backgroundColor: theme.background }, style]}
      contentContainerStyle={contentStyle}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

const BottomContentInset = Spacing.four;

type ButtonProps = Omit<PressableProps, "children"> & {
  label: string;
  loading?: boolean;
};

export function PrimaryButton({
  label,
  loading = false,
  disabled,
  ...props
}: ButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? label}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.accent },
        (pressed || disabled) && styles.buttonDimmed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={theme.onAccent} />
      ) : (
        <AppText style={[styles.buttonText, { color: theme.onAccent }]}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  loading = false,
  disabled,
  ...props
}: ButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? label}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        styles.secondaryButton,
        { borderColor: theme.border },
        (pressed || disabled) && styles.buttonDimmed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={theme.accent} />
      ) : (
        <AppText tone="accent" style={styles.buttonText}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

export function TagChip({
  label,
  selected = false,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  const theme = useTheme();
  const content = (
    <AppText tone={selected ? "accent" : "secondary"} variant="caption">
      {label}
    </AppText>
  );
  const style = [
    styles.chip,
    { backgroundColor: selected ? theme.accentSoft : theme.backgroundElement },
  ];

  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={style}
    >
      {content}
    </Pressable>
  );
}

export type ItemCardProps = {
  title: string;
  category: string;
  image?: ImageSource;
  tags?: string[];
  onPress?: () => void;
};

export function ItemCard({
  title,
  category,
  image,
  tags = [],
  onPress,
}: ItemCardProps) {
  const theme = useTheme();
  const content = (
    <>
      <View
        style={[styles.itemImage, { backgroundColor: theme.backgroundElement }]}
      >
        {image ? (
          <Image
            source={image}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <AppText tone="muted" variant="caption">
            No photo yet
          </AppText>
        )}
      </View>
      <View style={styles.itemDetails}>
        <AppText variant="title" numberOfLines={1}>
          {title}
        </AppText>
        <AppText tone="secondary" variant="caption">
          {category}
        </AppText>
        {!!tags.length && (
          <View style={styles.tagRow}>
            {tags.map((tag) => (
              <TagChip key={tag} label={tag} />
            ))}
          </View>
        )}
      </View>
    </>
  );

  if (onPress)
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${title}`}
        onPress={onPress}
        style={[styles.itemCard, { backgroundColor: theme.card }]}
      >
        {content}
      </Pressable>
    );
  return (
    <View style={[styles.itemCard, { backgroundColor: theme.card }]}>
      {content}
    </View>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  const theme = useTheme();

  return (
    <View style={styles.state}>
      <View style={[styles.stateIcon, { backgroundColor: theme.accentSoft }]}>
        <AppText tone="accent" variant="heading">
          +
        </AppText>
      </View>
      <AppText variant="title">{title}</AppText>
      <AppText tone="secondary" style={styles.stateDescription}>
        {description}
      </AppText>
      {action}
    </View>
  );
}

export function LoadingState({
  label = "Loading your wardrobe...",
}: {
  label?: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.state}>
      <ActivityIndicator color={theme.accent} size="large" />
      <AppText
        tone="secondary"
        variant="caption"
        style={styles.stateDescription}
      >
        {label}
      </AppText>
    </View>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  action,
}: {
  title?: string;
  description: string;
  action?: ReactNode;
}) {
  const theme = useTheme();

  return (
    <View style={styles.state}>
      <View
        style={[
          styles.stateIcon,
          styles.errorIcon,
          { backgroundColor: theme.errorSoft },
        ]}
      >
        <AppText tone="error" variant="title">
          !
        </AppText>
      </View>
      <AppText variant="title">{title}</AppText>
      <AppText tone="secondary" style={styles.stateDescription}>
        {description}
      </AppText>
      {action}
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <AppText variant="title">{title}</AppText>
      {actionLabel && onAction && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
        >
          <AppText tone="accent" variant="caption">
            {actionLabel}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  screenContent: {
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    paddingHorizontal: Spacing.four,
    gap: Spacing.five,
  },
  button: {
    minHeight: 48,
    borderRadius: Radius.medium,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.five,
    ...Shadows.card,
  },
  secondaryButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonText: { ...Typography.button },
  buttonDimmed: { opacity: 0.5 },
  chip: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    alignSelf: "flex-start",
  },
  itemCard: { borderRadius: Radius.large, overflow: "hidden", ...Shadows.card },
  itemImage: {
    width: "100%",
    aspectRatio: 1.25,
    alignItems: "center",
    justifyContent: "center",
  },
  itemDetails: { padding: Spacing.four, gap: Spacing.one },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.one,
    marginTop: Spacing.two,
  },
  state: {
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two,
    paddingVertical: Spacing.six,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.large,
  },
  stateIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  errorIcon: {},
  stateDescription: { textAlign: "center", maxWidth: 300 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
