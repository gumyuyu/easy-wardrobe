import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { fetch } from "expo/fetch";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const BACKEND_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000"
).replace(/\/+$/, "");

type RemoveBackgroundResponse = {
  mimeType: string;
  imageBase64: string;
  message: string;
};

function decodeBase64(base64: string) {
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

export default function AddPhotoScreen() {
  const router = useRouter();
  const { editId } = useLocalSearchParams<{ editId?: string }>();
  const [originalImage, setOriginalImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const [processedImageUri, setProcessedImageUri] = useState<string | null>(
    null,
  );
  const [processedImage, setProcessedImage] =
    useState<RemoveBackgroundResponse | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [isSavingImage, setIsSavingImage] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Permission required",
        "Camera permission is required to take a photo.",
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.9,
    });

    if (!result.canceled && result.assets.length > 0) {
      setOriginalImage(result.assets[0]);
      setProcessedImageUri(null);
      setProcessedImage(null);
      setErrorMessage(null);
    }
  }

  async function choosePhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.9,
    });

    if (!result.canceled && result.assets.length > 0) {
      setOriginalImage(result.assets[0]);
      setProcessedImageUri(null);
      setProcessedImage(null);
      setErrorMessage(null);
    }
  }

  async function handleRemoveBackground() {
    if (!originalImage) {
      return;
    }

    try {
      setIsProcessing(true);
      setErrorMessage(null);

      const formData = new FormData();

      if (Platform.OS === "web") {
        if (!originalImage.file) {
          throw new Error(
            "Unable to read the selected image. Please choose it again.",
          );
        }

        formData.append(
          "file",
          originalImage.file,
          originalImage.fileName ?? originalImage.file.name,
        );
      } else {
        formData.append("file", new File(originalImage.uri));
      }

      const response = await fetch(
        `${BACKEND_URL}/api/images/remove-background`,
        {
          method: "POST",
          body: formData,
          headers: {
            Accept: "application/json",
          },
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

      const data = (await response.json()) as RemoveBackgroundResponse;

      const processedUri = `data:${data.mimeType};base64,${data.imageBase64}`;

      setProcessedImage(data);
      setProcessedImageUri(processedUri);
    } catch (error) {
      console.error(error);

      setErrorMessage(
        error instanceof Error ? error.message : "Unable to process the image.",
      );
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleUseImage() {
    if (!processedImage) {
      return;
    }

    try {
      setIsSavingImage(true);
      let imageUri: string;

      if (Platform.OS === "web") {
        const imageBlob = new Blob([decodeBase64(processedImage.imageBase64)], {
          type: processedImage.mimeType,
        });
        imageUri = URL.createObjectURL(imageBlob);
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
        imageFile.write(decodeBase64(processedImage.imageBase64));
        imageUri = imageFile.uri;
      }

      router.push({
        pathname: "/wardrobe/add",
        params: {
          imageUri,
          ...(editId ? { editId } : {}),
        },
      });
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to save the processed image.",
      );
    } finally {
      setIsSavingImage(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Add Clothing Photo</Text>

      <View style={styles.buttonGroup}>
        <Button title="Take Photo" onPress={takePhoto} />
        <Button title="Choose Photo" onPress={choosePhoto} />
      </View>

      {originalImage && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Original Image</Text>

          <Image source={{ uri: originalImage.uri }} style={styles.image} />
        </View>
      )}

      <View style={styles.processButton}>
        <Button
          title={isProcessing ? "Removing Background..." : "Remove Background"}
          onPress={handleRemoveBackground}
          disabled={!originalImage || isProcessing}
        />
      </View>

      {isProcessing && (
        <View style={styles.loading}>
          <ActivityIndicator size="large" />
          <Text>Processing image...</Text>
        </View>
      )}

      {processedImageUri && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Background-Removed Image</Text>

          <View style={styles.transparentPreview}>
            <Image source={{ uri: processedImageUri }} style={styles.image} />
          </View>

          <Text style={styles.successText}>
            Background removed successfully.
          </Text>

          <Button
            title={isSavingImage ? "Saving Image..." : "Use This Image"}
            onPress={handleUseImage}
            disabled={isSavingImage}
          />
        </View>
      )}

      {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: "#FAF8F5",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 20,
    color: "#292522",
  },
  buttonGroup: {
    gap: 12,
    marginBottom: 20,
  },
  processButton: {
    marginVertical: 20,
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 10,
    color: "#292522",
  },
  image: {
    width: "100%",
    height: 280,
    resizeMode: "contain",
    backgroundColor: "#EDE9E3",
    borderRadius: 12,
  },
  transparentPreview: {
    backgroundColor: "#D9D9D9",
    borderRadius: 12,
    padding: 10,
  },
  loading: {
    alignItems: "center",
    gap: 10,
    marginVertical: 20,
  },
  successText: {
    color: "green",
    marginVertical: 12,
  },
  errorText: {
    color: "red",
    marginTop: 20,
  },
});
