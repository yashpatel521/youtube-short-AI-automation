import os
import uuid
import asyncio
from pathlib import Path
from fastapi import APIRouter, HTTPException, BackgroundTasks

from app.config import OUTPUT_DIR
from app.services import db_service, ai_service, video_engine, youtube_service
from app.models import AutoGeneratePostRequest, SuggestionRequest

router = APIRouter(prefix="/api/video", tags=["video"])


def run_auto_generate_and_post(job_id: str, prompt_query: str, idea_title: str):
    """Background task to generate script, compile with Pexels, and publish to YouTube."""
    db_service.update_job(job_id, status="generating", progress=10, add_log="Script generation starting...")
    try:
        db_service.update_job(job_id, add_log=f"Querying Gemini for topic: '{prompt_query}'...")
        package = ai_service.generate_script(topic=prompt_query, previous_shorts=[], competitor_shorts=[])
        script_text = "\n".join([seg.narration for seg in package.segments])
        db_service.update_job(
            job_id,
            progress=30,
            add_log=f"Script generated: '{package.title}' ({len(package.segments)} segments). Rendering video...",
        )

        segments_dict = [seg.model_dump() for seg in package.segments]
        db_service.update_job(job_id, status="rendering", progress=45, add_log="Downloading Pexels clips & stitching...")

        video_path = asyncio.run(
            video_engine.compile_video(
                script_text=script_text,
                pexels_query=prompt_query,
                background_source="pexels",
                segments=segments_dict,
                progress_callback=lambda p: db_service.update_job(
                    job_id, progress=45 + int(p * 0.35), add_log=f"Rendering progress: {p}%"
                ),
            )
        )

        video_filename = video_path.name
        db_service.add_history_entry(video_filename, package.title)
        db_service.update_job(
            job_id,
            progress=85,
            add_log="Video compiled successfully. Generating SEO metadata tags...",
        )

        meta = ai_service.generate_youtube_metadata(title=package.title, description=package.description)
        db_service.update_job(job_id, progress=90, add_log="Metadata ready. Uploading to YouTube channel...")

        final_title = package.title if "#shorts" in package.title.lower() else f"{package.title} #shorts #viral"
        cat_id = meta.category_id or getattr(package, "category_id", "24") or "24"

        res = youtube_service.upload_short(
            video_path=str(video_path),
            title=final_title,
            description=package.description,
            tags=meta.tags,
            privacy_status="public",
            category_id=cat_id,
        )

        if res.get("success", False):
            yt_id = res.get("video_id")
            db_service.mark_history_as_posted(video_filename, yt_id)

            if yt_id:
                try:
                    youtube_service.like_video(yt_id)
                    db_service.update_job(job_id, add_log="Default like applied to newly posted Short.")
                except Exception as l_err:
                    print(f"Could not like video: {l_err}")

                pinned_q = (getattr(package, "pinned_comment", "") or "").strip()
                if not pinned_q or len(pinned_q) < 5:
                    pinned_q = "What are your thoughts on this? Drop your reaction below and subscribe for more!"

                try:
                    youtube_service.post_video_comment(yt_id, pinned_q)
                    db_service.update_job(job_id, add_log=f"Pinned discussion comment posted: '{pinned_q}'")
                except Exception as p_err:
                    print(f"Could not post pinned comment: {p_err}")

            db_service.update_job(
                job_id,
                status="completed",
                progress=100,
                video_path=str(video_path),
                video_filename=video_filename,
                add_log=f"Short posted successfully! https://youtube.com/watch?v={yt_id}",
            )
        else:
            raise RuntimeError(res.get("error", "YouTube upload failed"))

    except Exception as e:
        error_msg = str(e)
        print(f"Error in auto-generation & post: {error_msg}")
        db_service.update_job(
            job_id,
            status="failed",
            error=error_msg,
            add_log=f"Autopost job failed: {error_msg}",
        )


@router.get("/jobs")
def get_all_jobs_endpoint():
    """Retrieves background auto-generation jobs tracked in SQLite."""
    return {"jobs": db_service.get_all_jobs()}


@router.get("/history")
def get_video_history():
    """Returns compiled videos and their YouTube upload status."""
    return {"history": db_service.get_history()}


@router.delete("/delete/{filename}")
def delete_video(filename: str):
    """Deletes a video record from SQLite and removes the physical file from output/."""
    safe_name = Path(filename).name
    file_path = OUTPUT_DIR / safe_name
    if file_path.exists():
        try:
            os.remove(file_path)
        except Exception as e:
            print(f"Error removing physical file: {e}")

    db_service.delete_history_entry(safe_name)
    return {"success": True}


@router.post("/script/suggest-ideas")
def suggest_viral_ideas_endpoint(req: SuggestionRequest):
    """Uses Gemini API to suggest 3 viral Shorts ideas based on channel history."""
    try:
        ideas = ai_service.suggest_viral_ideas(
            previous_shorts=req.previous_shorts or [],
            competitor_shorts=req.competitor_shorts or [],
            api_key_override=req.gemini_key,
        )
        return {"suggestions": ideas}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini ideas generation error: {str(e)}")


@router.post("/viral-ideas/auto-generate-post")
def auto_generate_and_post_idea(req: AutoGeneratePostRequest, background_tasks: BackgroundTasks):
    """Starts background pipeline to write, compile, and publish a Short for a suggested idea."""
    if not youtube_service.is_authenticated():
        raise HTTPException(status_code=401, detail="YouTube account is not authenticated.")

    job_id = str(uuid.uuid4())
    db_service.create_job(job_id, status="queued", progress=0)
    db_service.update_job(job_id, add_log="One-click generation and publish queued...")

    background_tasks.add_task(run_auto_generate_and_post, job_id, req.prompt_query, req.idea_title)
    return {"job_id": job_id}
