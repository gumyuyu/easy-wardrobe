from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.image import router as images_router

app = FastAPI(
    title="WardrobeWise Backend",
    version="0.1.0",
)

# Development-only CORS configuration.
# Restrict this more carefully before production deployment.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(images_router)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "wardrobewise-backend",
    }
