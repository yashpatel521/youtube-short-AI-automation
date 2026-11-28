from typing import Dict, Any
from fastapi import APIRouter, HTTPException

from app.services import db_service, automation_worker

router = APIRouter(prefix="/api/automation", tags=["Autopost Automation"])


@router.post("/start")
def start_automation():
    """Starts the autopost automation background loop."""
    try:
        automation_worker.start()
        return {"status": "success", "message": "Automation worker loop started."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start automation: {str(e)}")


@router.post("/stop")
def stop_automation():
    """Stops the autopost automation background loop."""
    try:
        automation_worker.stop()
        return {"status": "success", "message": "Automation worker loop stopped."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to stop automation: {str(e)}")


@router.get("/status")
def get_automation_status() -> Dict[str, Any]:
    """Retrieves current running status, viral telemetry, logs, and processed videos history."""
    try:
        running = automation_worker.is_running()
        keywords = "Gemini AI Dynamic Keyword Engine (Channel-Trained)"
        last_keyword = db_service.get_automation_state("last_keyword", "Auto-generating...")
        last_style = db_service.get_automation_state("last_style", "")
        last_viral_score = db_service.get_automation_state("last_viral_score", "")
        last_title = db_service.get_automation_state("last_title", "")
        last_youtube_id = db_service.get_automation_state("last_youtube_id", "")
        last_published_at = db_service.get_automation_state("last_published_at", "")
        progress = int(db_service.get_automation_state("progress", "0") or 0)
        progress_stage = db_service.get_automation_state("progress_stage", "Idle")
        interval = int(db_service.get_automation_state("interval_seconds", str(automation_worker.default_interval)))

        logs = db_service.get_automation_logs(limit=100)
        processed = db_service.get_processed_videos()

        return {
            "running": running,
            "keywords": keywords,
            "last_keyword": last_keyword,
            "last_style": last_style,
            "last_viral_score": last_viral_score,
            "last_title": last_title,
            "last_youtube_id": last_youtube_id,
            "last_published_at": last_published_at,
            "progress": progress,
            "progress_stage": progress_stage,
            "interval_seconds": interval,
            "logs": logs,
            "processed": processed,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve status: {str(e)}")


@router.post("/clear-logs")
def clear_logs():
    """Clears automation logs history."""
    try:
        db_service.clear_automation_logs()
        db_service.add_automation_log("Automation log stream cleared by user.", "INFO")
        return {"status": "success", "message": "Logs cleared."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to clear logs: {str(e)}")
