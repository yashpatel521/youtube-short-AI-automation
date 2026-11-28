from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.services.comment_worker import comment_worker
from app.routers import youtube, video, settings, automation, comments

app = FastAPI(
    title="Helios Studio — YouTube Shorts Automation API",
    description="Backend API for channel analytics, autopost automation, AI comment auto-reply, Shorts management, and settings.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(settings.router)
app.include_router(youtube.router)
app.include_router(video.router)
app.include_router(automation.router)
app.include_router(comments.router)

try:
    comment_worker.start()
except Exception as e:
    print(f"Failed to start comment worker: {e}")
