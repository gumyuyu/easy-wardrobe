import base64
from io import BytesIO
from typing import Annotated

from fastapi import APIRouter, File, HTTPException, UploadFile
from PIL import Image
from rembg import new_session, remove

router = APIRouter(
    prefix="/api/images",
    tags=["images"],
)

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

# Load the model once when the backend starts.
# Do not create a new model session for every request.
background_session = new_session("u2net")


def crop_transparent_edges(image_bytes: bytes) -> bytes:
    """
    Crop transparent margins after background removal.
    """
    image = Image.open(BytesIO(image_bytes)).convert("RGBA")

    alpha_channel = image.getchannel("A")
    bounding_box = alpha_channel.getbbox()

    if bounding_box is not None:
        image = image.crop(bounding_box)

    output = BytesIO()
    image.save(output, format="PNG")

    return output.getvalue()


@router.post("/remove-background")
async def remove_background(
    file: Annotated[UploadFile, File()],
):
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only JPEG, PNG and WebP images are supported.",
        )

    input_bytes = await file.read()

    if not input_bytes:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty.",
        )

    if len(input_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="The image must be smaller than 10 MB.",
        )

    try:
        processed_bytes = remove(
            input_bytes,
            session=background_session,
        )

        processed_bytes = crop_transparent_edges(processed_bytes)

        image_base64 = base64.b64encode(processed_bytes).decode("utf-8")

        return {
            "mimeType": "image/png",
            "imageBase64": image_base64,
            "message": "Background removed successfully.",
        }

    except Exception as error:
        print(f"Background-removal error: {error}")

        raise HTTPException(
            status_code=500,
            detail="The server could not remove the image background.",
        ) from error

    finally:
        await file.close()
