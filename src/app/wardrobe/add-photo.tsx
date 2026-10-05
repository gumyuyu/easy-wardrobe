import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";

const BACKEND_URL = "http://192.168.1.108:8000";
// Replace this with your Windows computer's IPv4 address.
// Use http://127.0.0.1:8000 only when testing from the computer itself.

type RemoveBackgroundResponse = {
  mimeType: string;
  imageBase64: string;
  message: string;
};

export default function AddPhotoScreen( ) {
  const [originalImageUri, setOriginalImageUri] = useState<string | null>(
    null
  );

  const [processedImageUri, setProcessedImageUri] = useState<string | null>(
    null
  );

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function takePhoto() {
    const permission =
      await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Permission required",
        "Camera permission is required to take a photo."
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
      setOriginalImageUri(result.assets[0].uri);
      setProcessedImageUri(null);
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
      setOriginalImageUri(result.assets[0].uri);
      setProcessedImageUri(null);
      setErrorMessage(null);
    }
  }

  async function handleRemoveBackground() {
    if (!originalImageUri) {
      return;
    }

    try {
      setIsProcessing(true);
      setErrorMessage(null);

      const formData = new FormData();

      formData.append("file", {
        uri: originalImageUri,
        name: "clothing-photo.jpg",
        type: "image/jpeg",
      } as any);

      const response = await fetch(
        `${BACKEND_URL}/api/images/remove-background`,
        {
          method: "POST",
          body: formData,
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Background removal failed.");
      }

      const data =
        (await response.json()) as RemoveBackgroundResponse;

      const processedUri =
        `data:${data.mimeType};base64,${data.imageBase64}`;

      setProcessedImageUri(processedUri);
    } catch (error) {
      console.error(error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to process the image."
      );
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Add Clothing Photo</Text>

      <View style={styles.buttonGroup}>
        <Button title="Take Photo" onPress={takePhoto} />
        <Button title="Choose Photo" onPress={choosePhoto} />
      </View>

      {originalImageUri && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Original Image</Text>

          <Image
            source={{ uri: originalImageUri }}
            style={styles.image}
          />
        </View>
      )}

      <View style={styles.processButton}>
        <Button
          title={
            isProcessing
              ? "Removing Background..."
              : "Remove Background"
          }
          onPress={handleRemoveBackground}
          disabled={!originalImageUri || isProcessing}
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
          <Text style={styles.sectionTitle}>
            Background-Removed Image
          </Text>

          <View style={styles.transparentPreview}>
            <Image
              source={{ uri: processedImageUri }}
              style={styles.image}
            />
          </View>

          <Text style={styles.successText}>
            Background removed successfully.
          </Text>

          <Button
            title="Use This Image"
            onPress={() => {
              // Later, navigate to the item details form.
              // Example:
              // router.push({
              //   pathname: "/wardrobe/add",
              //   params: { imageUri: processedImageUri },
              // });
              Alert.alert("Image selected", "You can now continue.");
            }}
          />
        </View>
      )}

      {errorMessage && (
        <Text style={styles.errorText}>{errorMessage}</Text>
      )}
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
