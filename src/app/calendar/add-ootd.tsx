import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    View,
} from "react-native";

import {
    AppText,
    ErrorState,
    LoadingState,
    PrimaryButton,
    SecondaryButton,
} from "@/components/ui/design-system";
import { Radius, Spacing } from "@/constants/theme";
import { getOotdEntry, saveOotdEntry } from "@/data/ootd-data";
import { getOutfits, type Outfit } from "@/data/outfit-data";
import { getWardrobeItems, type WardrobeItem } from "@/data/wardrobe-data";
import { useTheme } from "@/hooks/use-theme";
import {
    pickWardrobeImage,
    type WardrobeMedia,
} from "@/services/temporary-media-service";
import { formatLocalDate, toLocalDateString } from "@/utils/local-date";

export default function AddOotdScreen() {
  const router = useRouter();
  const theme = useTheme();
  const params = useLocalSearchParams<{ date?: string; editId?: string }>();
  const [date, setDate] = useState(params.date ?? toLocalDateString());
  const [title, setTitle] = useState("");
  const [occasion, setOccasion] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [selectedOutfit, setSelectedOutfit] = useState<string>();
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [media, setMedia] = useState<WardrobeMedia | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      getWardrobeItems(),
      getOutfits(),
      getOotdEntry(params.date ?? date),
    ])
      .then(([loadedItems, loadedOutfits, existing]) => {
        setItems(loadedItems);
        setOutfits(loadedOutfits);
        if (existing) {
          setTitle(existing.title);
          setOccasion(existing.occasion);
          setNotes(existing.notes);
          setSelectedOutfit(existing.outfitId);
          setSelectedItems(existing.itemIds);
        }
      })
      .catch(() => setError("We could not load the OOTD form."))
      .finally(() => setLoading(false));
  }, [params.date]);
  const save = async () => {
    const uniqueItems = [...new Set(selectedItems)];
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(new Date(`${date}T00:00:00`).getTime())
    )
      return setError("Use a valid local date in YYYY-MM-DD format.");
    if (!title.trim()) return setError("Add an outfit title.");
    if (!uniqueItems.length && !selectedOutfit)
      return setError("Choose an outfit or at least one wardrobe item.");
    setSaving(true);
    setError(null);
    try {
      const outfit = selectedOutfit
        ? outfits.find((entry) => entry.id === selectedOutfit)
        : undefined;
      const outfitItems = outfit?.itemIds ?? [];
      const itemIds = [...new Set([...uniqueItems, ...outfitItems])];
      const entry = await saveOotdEntry(
        {
          date,
          title: title.trim(),
          occasion: occasion.trim() || "Everyday",
          notes: notes.trim(),
          itemIds,
          outfitId: selectedOutfit,
          imageUri: media?.uri,
        },
        selectedOutfit,
      );
      router.replace({
        pathname: "/(tabs)/calendar",
        params: { date: entry.date },
      });
    } catch {
      setError("We could not save this OOTD entry.");
    } finally {
      setSaving(false);
    }
  };
  const toggleItem = (id: string) =>
    setSelectedItems((current) =>
      current.includes(id)
        ? current.filter((itemId) => itemId !== id)
        : [...current, id],
    );
  if (loading)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Preparing OOTD form..." />
      </ScreenContainer>
    );
  if (error && !items.length)
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState
          description={error}
          action={
            <SecondaryButton
              label="Back to calendar"
              onPress={() => router.back()}
            />
          }
        />
      </ScreenContainer>
    );
  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <AppText tone="accent" variant="caption">
          OUTFIT OF THE DAY
        </AppText>
        <AppText variant="display">Record your day</AppText>
        <Field
          label="Date"
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
        />
        <AppText tone="secondary" variant="caption">
          {formatLocalDate(date)}
        </AppText>
        <Field
          label="Outfit title"
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Monday meeting"
        />
        <Field
          label="Occasion"
          value={occasion}
          onChangeText={setOccasion}
          placeholder="e.g. Work"
        />
        <AppText variant="title">Saved outfit</AppText>
        <View style={styles.chips}>
          {outfits.map((outfit) => (
            <Pressable
              key={outfit.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: selectedOutfit === outfit.id }}
              onPress={() =>
                setSelectedOutfit(
                  selectedOutfit === outfit.id ? undefined : outfit.id,
                )
              }
              style={[
                styles.chip,
                {
                  backgroundColor:
                    selectedOutfit === outfit.id
                      ? theme.accentSoft
                      : theme.backgroundElement,
                },
              ]}
            >
              <AppText>{outfit.name}</AppText>
            </Pressable>
          ))}
        </View>
        <AppText variant="title">Or choose wardrobe items</AppText>
        <View style={styles.chips}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selectedItems.includes(item.id) }}
              onPress={() => toggleItem(item.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: selectedItems.includes(item.id)
                    ? theme.accentSoft
                    : theme.backgroundElement,
                },
              ]}
            >
              <AppText>{item.name}</AppText>
            </Pressable>
          ))}
        </View>
        <SecondaryButton
          label="Add optional OOTD image"
          onPress={async () => setMedia(await pickWardrobeImage("library"))}
        />
        <AppText tone="secondary" variant="caption">
          {media ? "Image selected" : "No image selected"}
        </AppText>
        <Field
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="How did this outfit feel?"
        />
        {error && (
          <AppText tone="error" accessibilityRole="alert">
            {error}
          </AppText>
        )}
        <PrimaryButton
          label="Save OOTD"
          onPress={save}
          disabled={saving}
          loading={saving}
        />
        <SecondaryButton label="Cancel" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="bodyMedium">{label}</AppText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        multiline={multiline}
        accessibilityLabel={label}
        style={[
          styles.input,
          multiline && styles.multiline,
          {
            color: theme.text,
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    padding: Spacing.four,
    paddingTop: Spacing.six,
    paddingBottom: Spacing.nine,
    gap: Spacing.three,
  },
  field: { gap: Spacing.two },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: Radius.medium,
    paddingHorizontal: Spacing.four,
    fontSize: 16,
  },
  multiline: {
    minHeight: 90,
    paddingTop: Spacing.three,
    textAlignVertical: "top",
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  chip: {
    minHeight: 44,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    alignItems: "center",
    justifyContent: "center",
  },
});
