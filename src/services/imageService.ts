export type RemoveBackgroundResponse = {
  mimeType: string;
  imageBase64: string;
  message: string;
};

export async function removeBackground(
  imageUri: string,
  backendBaseUrl: string
 ): Promise<string> {
  const formData = new FormData();

  formData.append("file", {
    uri: imageUri,
    name: "clothing-photo.jpg",
    type: "image/jpeg",
  } as any);

  const response = await fetch(
    `${backendBaseUrl}/api/images/remove-background`,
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

  return `data:${data.mimeType};base64,${data.imageBase64}`;
}
