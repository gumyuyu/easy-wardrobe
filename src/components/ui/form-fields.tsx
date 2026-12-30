import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/design-system";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={styles.field}>
      <AppText variant="bodyMedium">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((current) => !current)}
        style={[
          styles.dropdownTrigger,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <AppText tone={value ? "primary" : "muted"}>
          {value || placeholder}
        </AppText>
        <AppText tone="secondary">{expanded ? "▲" : "▼"}</AppText>
      </Pressable>
      {expanded && (
        <View
          style={[
            styles.dropdownList,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <ScrollView nestedScrollEnabled style={styles.dropdownScroll}>
            {options.map((option) => (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityLabel={option}
                accessibilityState={{ selected: value === option }}
                onPress={() => {
                  onChange(option);
                  setExpanded(false);
                }}
                style={[
                  styles.dropdownOption,
                  value === option && { backgroundColor: theme.accentSoft },
                ]}
              >
                <AppText tone={value === option ? "accent" : "primary"}>
                  {option}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

export function MultiSelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  const theme = useTheme();
  const selected = value
    ? value.split(",").map((item) => item.trim()).filter(Boolean)
    : [];
  const toggle = (option: string) => {
    const next = selected.includes(option)
      ? selected.filter((item) => item !== option)
      : [...selected, option];
    onChange(next.join(", "));
  };

  return (
    <View style={styles.field}>
      <AppText variant="bodyMedium">{label}</AppText>
      <View style={styles.seasonGrid}>
        {options.map((option) => {
          const checked = selected.includes(option);
          return (
            <Pressable
              key={option}
              accessibilityRole="checkbox"
              accessibilityLabel={option}
              accessibilityState={{ checked }}
              onPress={() => toggle(option)}
              style={styles.multiOption}
            >
              <View
                style={[
                  styles.checkbox,
                  {
                    borderColor: checked ? theme.accent : theme.border,
                    backgroundColor: checked
                      ? theme.accentSoft
                      : theme.surface,
                  },
                ]}
              >
                {checked && (
                  <AppText tone="accent" variant="caption">
                    ✓
                  </AppText>
                )}
              </View>
              <AppText variant="caption">{option}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.two },
  dropdownTrigger: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.four,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownList: {
    borderWidth: 1,
    borderRadius: Radius.medium,
    overflow: "hidden",
    maxHeight: 220,
  },
  dropdownScroll: { maxHeight: 220 },
  dropdownOption: {
    minHeight: 50,
    paddingHorizontal: Spacing.four,
    justifyContent: "center",
  },
  seasonGrid: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.one,
  },
  multiOption: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
    flex: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
