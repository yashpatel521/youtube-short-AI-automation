from typing import Optional
from fastapi import APIRouter, HTTPException, Query, Body
from fastapi.responses import RedirectResponse

from app.config import PORT
from app.services import youtube_service

router = APIRouter(prefix="/api/youtube", tags=["youtube"])


@router.get("/auth-url")
def get_youtube_auth_url(redirect_uri: str = Query(f"http://localhost:{PORT}/api/youtube/callback")):
    """Generates OAuth2 authentication URL."""
    try:
        url = youtube_service.get_auth_url(redirect_uri)
        return {"url": url}
    except FileNotFoundError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OAuth Flow initialization error: {str(e)}")


@router.get("/callback")
def youtube_callback(code: str, state: Optional[str] = None):
    """Callback redirect target for Google OAuth code exchange."""
    redirect_uri = f"http://localhost:{PORT}/api/youtube/callback"
    try:
        youtube_service.fetch_token_from_code(code, redirect_uri)
        return RedirectResponse(url="http://localhost:5173/settings?auth=success")
    except Exception as e:
        return RedirectResponse(url=f"http://localhost:5173/settings?auth=error&detail={str(e)}")


@router.get("/channel")
def get_channel_info():
    """Retrieves current channel statistics and recent Shorts performance."""
    if not youtube_service.is_authenticated():
        raise HTTPException(status_code=401, detail="YouTube account is not authenticated. Please log in first.")

    stats = youtube_service.get_channel_stats()
    if "error" in stats:
        raise HTTPException(status_code=500, detail=stats["error"])
    return stats


@router.get("/all-shorts")
def get_all_channel_shorts():
    """Retrieves all uploaded Shorts across the user's YouTube channel with full pagination."""
    if not youtube_service.is_authenticated():
        raise HTTPException(status_code=401, detail="YouTube account is not authenticated. Please log in first.")

    shorts = youtube_service.fetch_all_channel_shorts()
    return {"shorts": shorts, "total": len(shorts)}


@router.delete("/videos/{video_id}")
def delete_live_video(video_id: str):
    """Permanently deletes a video from the live YouTube channel."""
    if not youtube_service.is_authenticated() and not video_id.startswith("mock_"):
        raise HTTPException(status_code=401, detail="YouTube client is not authenticated.")

    res = youtube_service.delete_live_video(video_id)
    if not res.get("success"):
        raise HTTPException(status_code=500, detail=res.get("error", "Failed to delete live video"))
    return res


@router.post("/videos/batch-delete")
def batch_delete_live_videos(video_ids: list[str] = Body(..., embed=True)):
    """Permanently deletes multiple videos from the live YouTube channel."""
    if not youtube_service.is_authenticated():
        raise HTTPException(status_code=401, detail="YouTube client is not authenticated.")

    results = []
    for vid in video_ids:
        res = youtube_service.delete_live_video(vid)
        results.append({"video_id": vid, "success": res.get("success"), "error": res.get("error")})
    return {"results": results, "total_deleted": sum(1 for r in results if r["success"])}
