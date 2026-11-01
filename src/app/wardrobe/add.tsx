import DateTimePicker from "@react-native-community/datetimepicker";
import { Directory, File, Paths } from "expo-file-system";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { fetch } from "expo/fetch";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from "react-native";

import {
  AppText,
  ErrorState,
  LoadingState,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
} from "@/components/ui/design-system";
import { Radius, Spacing } from "@/constants/theme";
import {
  addWardrobeItem,
  getWardrobeItem,
  updateWardrobeItem,
  type WardrobeItem,
  type WardrobeMainType,
} from "@/data/wardrobe-data";
import { useTheme } from "@/hooks/use-theme";

const BACKEND_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000"
).replace(/\/+$/, "");

type RemoveBackgroundResponse = {
  mimeType: string;
  imageBase64: string;
  message: string;
};

type Draft = {
  name: string;
  mainType: WardrobeMainType | "";
  category: string;
  subcategory: string;
  brand: string;
  colour: string;
  season: string;
  occasion: string;
  tags: string;
  price: string;
  currency: string;
  purchaseDate: string;
  openedDate: string;
  manufacturerExpiryDate: string;
  periodAfterOpening: string;
  reminderEnabled: boolean;
  notes: string;
  productUrl: string;
};

const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const initialDraft: Draft = {
  name: "",
  mainType: "",
  category: "",
  subcategory: "",
  brand: "",
  colour: "",
  season: "",
  occasion: "",
  tags: "",
  price: "",
  currency: "HKD",
  purchaseDate: formatDate(new Date()),
  openedDate: "",
  manufacturerExpiryDate: "",
  periodAfterOpening: "",
  reminderEnabled: false,
  notes: "",
  productUrl: "",
};

export default function AddItemScreen() {
  const router = useRouter();
  const theme = useTheme();
  const params = useLocalSearchParams<{
    productUrl?: string;
    retailer?: string;
    editId?: string;
    imageUri?: string;
  }>();
  const [draft, setDraft] = useState<Draft>({
    ...initialDraft,
    productUrl: params.productUrl ?? "",
    brand: params.retailer ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>(
    {},
  );
  const [imageUri, setImageUri] = useState<string | null>(
    params.imageUri ?? null,
  );
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoProcessed, setPhotoProcessed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [existingItem, setExistingItem] = useState<WardrobeItem | null>(null);
  const [isLoadingItem, setIsLoadingItem] = useState(Boolean(params.editId));
  const [showPurchaseDatePicker, setShowPurchaseDatePicker] = useState(false);

  useEffect(() => {
    if (!params.editId) {
      setDraft((current) => ({
        ...current,
        productUrl: params.productUrl ?? current.productUrl,
        brand: params.retailer ?? current.brand,
      }));
      return;
    }
    getWardrobeItem(params.editId)
      .then((item) => {
        if (!item) {
          setSaveError("This item could not be found.");
        } else {
          setExistingItem(item);
          setImageUri(params.imageUri ?? item.imageUri ?? null);
          setDraft({
            name: item.name,
            mainType: item.mainType,
            category: item.subcategory ?? item.category,
            subcategory: item.subcategory ?? "",
            brand: item.brand,
            colour: item.colour,
            season: item.season,
            occasion: item.occasion,
            tags: item.tags.join(", "),
            price: item.price?.toString() ?? "",
            currency: item.currency ?? "HKD",
            purchaseDate: item.purchaseDate ?? "",
            openedDate: item.openedDate ?? "",
            manufacturerExpiryDate: item.manufacturerExpiryDate ?? "",
            periodAfterOpening: item.periodAfterOpening ?? "",
            reminderEnabled: item.reminderEnabled ?? false,
            notes: item.notes ?? "",
            productUrl: item.productUrl ?? "",
          });
        }
      })
      .catch(() => setSaveError("We could not load this item."))
      .finally(() => setIsLoadingItem(false));
  }, [params.editId, params.imageUri, params.productUrl, params.retailer]);

  const update = <Key extends keyof Draft>(key: Key, value: Draft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const choosePhoto = async (source: "camera" | "library") => {
    setShowPhotoOptions(false);
    setPhotoError(null);
    setPhotoProcessed(false);
    setIsProcessingPhoto(true);

    try {
      if (source === "camera") {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            "Permission required",
            "Camera permission is required to take a photo.",
          );
          return;
        }
      }

      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ["images"],
              allowsEditing: true,
              aspect: [4, 3],
              quality: 0.9,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ["images"],
              allowsEditing: true,
              aspect: [4, 3],
              quality: 0.9,
            });

      if (result.canceled || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const formData = new FormData();

      if (Platform.OS === "web") {
        if (!asset.file) {
          throw new Error(
            "Unable to read the selected image. Please choose it again.",
          );
        }

        formData.append("file", asset.file, asset.fileName ?? asset.file.name);
      } else {
        formData.append("file", new File(asset.uri));
      }

      const response = await fetch(
        `${BACKEND_URL}/api/images/remove-background`,
        {
          method: "POST",
          body: formData,
          headers: { Accept: "application/json" },
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        let message = errorText;

        try {
          const errorData: unknown = JSON.parse(errorText);
          if (
            typeof errorData === "object" &&
            errorData !== null &&
            "detail" in errorData &&
            typeof errorData.detail === "string"
          ) {
            message = errorData.detail;
          }
        } catch {
          // Keep the plain-text response when the server did not return JSON.
        }

        throw new Error(
          message || `Background removal failed (${response.status}).`,
        );
      }

      const processed = (await response.json()) as RemoveBackgroundResponse;

      if (Platform.OS === "web") {
        setImageUri(
          `data:${processed.mimeType};base64,${processed.imageBase64}`,
        );
      } else {
        const imageDirectory = new Directory(Paths.document, "wardrobe-images");
        if (!imageDirectory.exists) {
          imageDirectory.create({ intermediates: true });
        }

        const imageFile = new File(
          imageDirectory,
          `wardrobe-${Date.now()}.png`,
        );
        imageFile.create();
        imageFile.write(processed.imageBase64, { encoding: "base64" });
        setImageUri(imageFile.uri);
      }

      setPhotoProcessed(true);
    } catch (error) {
      console.error(error);
      setPhotoError(
        error instanceof Error
          ? error.message
          : "Unable to process the selected photo.",
      );
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const validate = () => {
    const nextErrors: Partial<Record<keyof Draft, string>> = {};
    if (!draft.name.trim()) nextErrors.name = "Enter an item name.";
    if (!draft.mainType) nextErrors.mainType = "Choose a main type.";
    if (!draft.category.trim()) nextErrors.category = "Enter a category.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setIsSaving(true);
    setSaveError(null);
    const item: WardrobeItem = {
      id:
        existingItem?.id ??
        `${draft.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "")}-${Date.now()}`,
      name: draft.name.trim(),
      brand: draft.brand.trim(),
      mainType: draft.mainType as WardrobeMainType,
      category:
        draft.mainType === "makeup"
          ? "Makeup"
          : draft.mainType === "footwear"
            ? "Footwear"
            : "Clothing",
      subcategory: draft.subcategory.trim() || undefined,
      colour: draft.colour.trim() || "Not specified",
      season: draft.season.trim() || "All year",
      occasion: draft.occasion.trim() || "Everyday",
      tags: draft.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      price: draft.price ? Number(draft.price) : undefined,
      currency: draft.currency.trim() || undefined,
      purchaseDate: draft.purchaseDate.trim() || undefined,
      openedDate:
        draft.mainType === "makeup"
          ? draft.openedDate.trim() || undefined
          : undefined,
      manufacturerExpiryDate:
        draft.mainType === "makeup"
          ? draft.manufacturerExpiryDate.trim() || undefined
          : undefined,
      periodAfterOpening:
        draft.mainType === "makeup"
          ? draft.periodAfterOpening.trim() || undefined
          : undefined,
      reminderEnabled:
        draft.mainType === "makeup" ? draft.reminderEnabled : undefined,
      notes: draft.notes.trim() || undefined,
      wearCount: existingItem?.wearCount ?? 0,
      lastWorn: existingItem?.lastWorn,
      imageColor: existingItem?.imageColor ?? theme.accentSoft,
      imageLabel: imageUri ? "Photo" : (existingItem?.imageLabel ?? "New item"),
      imageUri: imageUri ?? undefined,
      createdAt: existingItem?.createdAt ?? new Date().toISOString(),
      productUrl: draft.productUrl.trim() || undefined,
    };
    try {
      if (existingItem) await updateWardrobeItem(existingItem.id, item);
      else await addWardrobeItem(item);
      setSuccess(true);
      setTimeout(() => router.replace("/wardrobe"), 900);
    } catch {
      setSaveError("The item could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  if (success)
    return (
      <View style={[styles.success, { backgroundColor: theme.background }]}>
        <AppText variant="heading">Item saved</AppText>
        <AppText tone="secondary">
          Your new piece is ready in My Wardrobe.
        </AppText>
      </View>
    );

  if (isLoadingItem)
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState label="Loading item for editing..." />
      </ScreenContainer>
    );
  if (params.editId && !existingItem && saveError)
    return (
      <ScreenContainer scrollable={false}>
        <ErrorState
          description={saveError}
          action={
            <SecondaryButton
              label="Back to wardrobe"
              onPress={() => router.replace("/wardrobe")}
            />
          }
        />
      </ScreenContainer>
    );

  const formIsValid =
    draft.name.trim().length > 0 &&
    draft.mainType.length > 0 &&
    draft.category.trim().length > 0;

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppText tone="accent" variant="caption">
          NEW WARDROBE PIECE
        </AppText>
        <AppText variant="display">
          {existingItem ? "Edit item" : "Add item"}
        </AppText>
        {draft.productUrl && (
          <View style={[styles.linkNote, { backgroundColor: theme.surface }]}>
            <AppText tone="secondary" variant="caption">
              Original product URL saved
            </AppText>
            <AppText numberOfLines={1} tone="muted" variant="caption">
              {draft.productUrl}
            </AppText>
          </View>
        )}
        {saveError && (
          <AppText tone="error" accessibilityRole="alert">
            {saveError}
          </AppText>
        )}
        <View style={[styles.preview, { backgroundColor: theme.accentSoft }]}>
          {imageUri ? (
            <Image
               source={{ uri: imageUri }}
              contentFit="contain"
              style={styles.previewImage}
            />
          ) : (
            <AppText tone="accent" variant="title">
              No photo yet
            </AppText>
          )}
        </View>
        {/* <SecondaryButton
          label={imageUri ? "Change photo" : "Add photo"}
          onPress={() => setShowPhotoOptions((visible) => !visible)}
          disabled={isProcessingPhoto}
        /> */}
        {/* {showPhotoOptions && ( */}
        <View style={styles.photoOptions}>
          <SecondaryButton
            label="Take a photo"
            onPress={() => choosePhoto("camera")}
          />
          <SecondaryButton
            label="Choose from album"
            onPress={() => choosePhoto("library")}
          />
        </View>
        {/* )} */}
        {isProcessingPhoto && (
          <View style={styles.photoStatus}>
            <ActivityIndicator color={theme.accent} />
            <AppText tone="secondary">Removing background...</AppText>
          </View>
        )}
        {/* {photoProcessed && (
          <AppText tone="success">
            Background removed. This image will be saved with the item.
          </AppText>
        )} */}
        {photoError && (
          <AppText tone="error" accessibilityRole="alert">
            {photoError}
          </AppText>
        )}
        <SecondaryButton
          label="Add from a product link"
          onPress={() => router.push("/wardrobe/add-link")}
        />
        <AppText tone="secondary" variant="caption">
          Or enter the item details manually below.
        </AppText>
        <Field
          label="Item name"
          value={draft.name}
          onChangeText={(value) => update("name", value)}
          error={errors.name}
          required
        />
        <ChipGroup
          label="Main type"
          options={[
            ["clothing", "Clothing"],
            ["footwear", "Footwear"],
            ["makeup", "Makeup"],
          ]}
          selected={draft.mainType}
          onSelect={(value) => update("mainType", value as WardrobeMainType)}
          error={errors.mainType}
        />
        <SelectField
          label="Category"
          value={draft.category}
          options={["Shirt", "Dress", "Pants", "Skirt", "Jacket", "Accessories"]}
          onChange={(value) => {
            update("category", value);
            update("subcategory", value);
          }}
          error={errors.category}
          required
          placeholder="Choose a category"
        />
        <Field
          label="Brand"
          value={draft.brand}
          onChangeText={(value) => update("brand", value)}
        />
        <ColourField
          value={draft.colour}
          onChange={(value) => update("colour", value)}
        />
        <SeasonField
          value={draft.season}
          onChange={(value) => update("season", value)}
        />
        <SelectField
          label="Occasion"
          value={draft.occasion}
          options={["Formal", "Casual", "Smart casual", "Versatile"]}
          onChange={(value) => update("occasion", value)}
          placeholder="Choose an occasion"
        />
        <Field
          label="Tags"
          value={draft.tags}
          onChangeText={(value) => update("tags", value)}
          placeholder="Separate tags with commas"
        />
        <View style={styles.inlineFields}>
          <Field
            label="Price"
            value={draft.price}
            onChangeText={(value) => update("price", value)}
            keyboardType="decimal-pad"
          />
          <Field
            label="Currency"
            value={draft.currency}
            onChangeText={(value) => update("currency", value)}
          />
        </View>
        <View style={styles.field}>
          <AppText variant="bodyMedium">Purchase date</AppText>
          {Platform.OS === "web" ? (
            <TextInput
              value={draft.purchaseDate}
              onChangeText={(value) => update("purchaseDate", value)}
              placeholder="YYYY-MM-DD"
              accessibilityLabel="Purchase date"
              style={[styles.input, { color: theme.text, backgroundColor: theme.surface, borderColor: theme.border }]}
            />
          ) : (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choose purchase date"
                onPress={() => setShowPurchaseDatePicker(true)}
                style={[styles.input, styles.dateButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <AppText>{draft.purchaseDate}</AppText>
              </Pressable>
              {showPurchaseDatePicker && (
                <DateTimePicker
                  value={draft.purchaseDate ? new Date(`${draft.purchaseDate}T12:00:00`) : new Date()}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  maximumDate={new Date()}
                  onChange={(_, selectedDate) => {
                    setShowPurchaseDatePicker(Platform.OS === "ios");
                    if (selectedDate) update("purchaseDate", formatDate(selectedDate));
                  }}
                />
              )}
            </>
          )}
        </View>
        {draft.mainType === "makeup" && (
          <View style={styles.makeupFields}>
            <Field
              label="Opened date"
              value={draft.openedDate}
              onChangeText={(value) => update("openedDate", value)}
              placeholder="YYYY-MM-DD"
            />
            <Field
              label="Manufacturer expiry date"
              value={draft.manufacturerExpiryDate}
              onChangeText={(value) => update("manufacturerExpiryDate", value)}
              placeholder="YYYY-MM-DD"
            />
            <Field
              label="Period after opening"
              value={draft.periodAfterOpening}
              onChangeText={(value) => update("periodAfterOpening", value)}
              placeholder="e.g. 12 months"
            />
            <View style={styles.switchRow}>
              <AppText>Enable makeup reminder</AppText>
              <Switch
                value={draft.reminderEnabled}
                onValueChange={(value) => update("reminderEnabled", value)}
                accessibilityLabel="Enable makeup reminder"
              />
            </View>
          </View>
        )}
        <Field
          label="Notes"
          value={draft.notes}
          onChangeText={(value) => update("notes", value)}
          multiline
        />
        <PrimaryButton
          label="Save item"
          onPress={save}
          disabled={!formIsValid || isSaving || isProcessingPhoto}
          loading={isSaving}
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
  error,
  required = false,
  placeholder,
  multiline = false,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  required?: boolean;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: "decimal-pad" | "default";
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="bodyMedium">
        {label}
        {required ? " *" : ""}
      </AppText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        multiline={multiline}
        keyboardType={keyboardType}
        accessibilityLabel={label}
        style={[
          styles.input,
          multiline && styles.multiline,
          {
            color: theme.text,
            backgroundColor: theme.surface,
            borderColor: error ? theme.error : theme.border,
          },
        ]}
      />
      {error && (
        <AppText tone="error" variant="caption" accessibilityRole="alert">
          {error}
        </AppText>
      )}
    </View>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
  error,
  required = false,
  placeholder,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  placeholder?: string;
}) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={styles.field}>
      <AppText variant="bodyMedium">
        {label}{required ? " *" : ""}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((current) => !current)}
        style={[styles.dropdownTrigger, { backgroundColor: theme.surface, borderColor: error ? theme.error : theme.border }]}
      >
        <AppText tone={value ? "primary" : "muted"}>{value || placeholder}</AppText>
        <AppText tone="secondary">{expanded ? "▲" : "▼"}</AppText>
      </Pressable>
      {expanded && (
        <View style={[styles.dropdownList, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <ScrollView nestedScrollEnabled style={styles.dropdownScroll}>
            {options.map((option) => (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ selected: value === option }}
                onPress={() => { onChange(option); setExpanded(false); }}
                style={[styles.dropdownOption, value === option && { backgroundColor: theme.accentSoft }]}
              >
                <AppText tone={value === option ? "accent" : "primary"}>{option}</AppText>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      {error && <AppText tone="error" variant="caption" accessibilityRole="alert">{error}</AppText>}
    </View>
  );
}

function ColourField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  const colours = ["Black", "White", "Grey", "Brown", "Beige", "Red", "Pink", "Orange", "Yellow", "Green", "Blue", "Purple"];
  return (
    <View style={styles.field}>
      <AppText variant="bodyMedium">Colour</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((current) => !current)}
        style={[styles.dropdownTrigger, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <AppText tone={value && colours.includes(value) ? "primary" : "muted"}>{colours.includes(value) ? value : "Choose a colour"}</AppText>
        <AppText tone="secondary">{expanded ? "▲" : "▼"}</AppText>
      </Pressable>
      {expanded && (
        <View style={[styles.dropdownList, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <ScrollView nestedScrollEnabled style={styles.dropdownScroll}>
            {colours.map((colour) => (
              <Pressable
                key={colour}
                accessibilityRole="radio"
                accessibilityState={{ selected: value === colour }}
                onPress={() => { onChange(colour); setExpanded(false); }}
                style={[styles.dropdownOption, value === colour && { backgroundColor: theme.accentSoft }]}
              >
                <AppText tone={value === colour ? "accent" : "primary"}>{colour}</AppText>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      <Field label="Custom colour (optional)" value={value && !colours.includes(value) ? value : ""} onChangeText={onChange} placeholder="Enter a custom colour" />
    </View>
  );
}

function SeasonField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const seasons = ["Spring", "Summer", "Autumn", "Winter"];
  const selected = value ? value.split(", ").filter(Boolean) : [];
  const toggle = (season: string) => {
    const next = selected.includes(season)
      ? selected.filter((item) => item !== season)
      : [...selected, season];
    onChange(next.join(", "));
  };
  return (
    <View style={styles.field}>
      <AppText variant="bodyMedium">Season</AppText>
      <View style={styles.seasonGrid}>
        {seasons.map((season) => {
          const checked = selected.includes(season);
          return (
            <Pressable
              key={season}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              onPress={() => toggle(season)}
              style={styles.checkboxRow}
            >
              <View style={[styles.checkbox, checked && styles.checkboxChecked]}>{checked ? <AppText tone="accent" variant="caption">✓</AppText> : null}</View>
              <AppText>{season}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function ChipGroup({
  label,
  options,
  selected,
  onSelect,
  error,
}: {
  label: string;
  options: Array<[string, string]>;
  selected: string;
  onSelect: (value: string) => void;
  error?: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="bodyMedium">{label} *</AppText>
      <View style={styles.chips}>
        {options.map(([value, text]) => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={text}
            accessibilityState={{ selected: selected === value }}
            onPress={() => onSelect(value)}
            style={[
              styles.chip,
              {
                backgroundColor:
                  selected === value
                    ? theme.accentSoft
                    : theme.backgroundElement,
                borderColor: selected === value ? theme.accent : "transparent",
              },
            ]}
          >
            <AppText
              tone={selected === value ? "accent" : "secondary"}
              variant="caption"
            >
              {text}
            </AppText>
          </Pressable>
        ))}
      </View>
      {error && (
        <AppText tone="error" variant="caption" accessibilityRole="alert">
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    padding: Spacing.four,
    paddingTop: Spacing.six,
    paddingBottom: Spacing.nine,
    gap: Spacing.four,
  },
  preview: {
    height: 150,
    borderRadius: Radius.large,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  previewImage: { width: "100%", height: "100%" },
  photoOptions: { gap: Spacing.two },
  photoStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  linkNote: {
    borderRadius: Radius.medium,
    padding: Spacing.three,
    gap: Spacing.one,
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
    minHeight: 100,
    paddingTop: Spacing.three,
    textAlignVertical: "top",
  },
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
  dropdownOption: { minHeight: 50, paddingHorizontal: Spacing.four, justifyContent: "center" },
  dateButton: { justifyContent: "center" },
  seasonGrid: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: Spacing.two },
  checkboxRow: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: Spacing.one, flex: 1 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#7A746B",
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: { borderColor: "#5B554E", backgroundColor: "#E8E1D4" },
  inlineFields: { flexDirection: "row", gap: Spacing.three },
  makeupFields: { gap: Spacing.four },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  chip: {
    minHeight: 44,
    borderRadius: Radius.pill,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    alignItems: "center",
    justifyContent: "center",
  },
  switchRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  success: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.six,
    gap: Spacing.two,
  },
});
