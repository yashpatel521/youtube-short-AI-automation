import asyncio
import datetime
import math
import random
import threading
import time
import traceback
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

TEMP_DIR = Path(__file__).resolve().parents[2] / "temp"

STYLE_PROFILES: Dict[str, Dict[str, Any]] = {
    "kids_animation_curiosity": {
        "voices": ["en-US-AnaNeural", "en-US-AvaNeural", "en-US-EmmaMultilingualNeural"],
        "highlight": "#FACC15",
        "mood": "upbeat",
    },
    "kids_riddle_challenge": {
        "voices": ["en-US-AnaNeural", "en-US-AvaNeural", "en-US-EmmaMultilingualNeural"],
        "highlight": "#FACC15",
        "mood": "upbeat",
    },
    "geopolitical_news": {
        "voices": ["en-US-AndrewNeural", "en-US-EricNeural"],
        "highlight": "#38BDF8",
        "mood": "suspense tension geopolitical news",
    },
    "trading_financial": {
        "voices": ["en-US-AndrewNeural", "en-US-GuyNeural"],
        "highlight": "#22C55E",
        "mood": "trading market shock tension",
    },
    "meme_news": {
        "voices": ["en-US-GuyNeural", "en-US-AvaNeural"],
        "highlight": "#FFD700",
        "mood": "funny meme upbeat",
    },
    "funny_comedy": {
        "voices": ["en-US-GuyNeural", "en-US-AvaNeural"],
        "highlight": "#FFD700",
        "mood": "funny comedy upbeat",
    },
    "meme_reaction": {
        "voices": ["en-US-GuyNeural", "en-US-AvaNeural"],
        "highlight": "#FFD700",
        "mood": "funny meme upbeat",
    },
    "dark_mystery": {
        "voices": ["en-US-AndrewNeural", "en-US-EricNeural"],
        "highlight": "#F59E0B",
        "mood": "dark mystery creepy",
    },
    "psychology_tricks": {
        "voices": ["en-US-AndrewNeural", "en-US-EmmaMultilingualNeural"],
        "highlight": "#38BDF8",
        "mood": "dark mystery suspense",
    },
    "would_you_rather": {
        "voices": ["en-US-GuyNeural", "en-US-AndrewNeural"],
        "highlight": "#FACC15",
        "mood": "suspense tension",
    },
    "sci_fi_what_if": {
        "voices": ["en-US-AndrewNeural", "en-US-AvaNeural"],
        "highlight": "#38BDF8",
        "mood": "suspense what if shock",
    },
    "reddit_story_twist": {
        "voices": ["en-US-AvaNeural", "en-US-EricNeural"],
        "highlight": "#F59E0B",
        "mood": "suspense dark mystery",
    },
}


class AutopostAutomationWorker:
    def __init__(self):
        self._thread: Optional[threading.Thread] = None
        self._stop_event = threading.Event()
        self.default_keywords = "Auto Gemini AI (Dynamic)"
        self.default_interval = 600
        self._channel_cache: List[dict] = []
        self._channel_cache_ts: float = 0.0

    @staticmethod
    def _set_progress(db_service: Any, percent: int, stage: str):
        pct = max(0, min(100, int(percent)))
        db_service.set_automation_state("progress", str(pct))
        db_service.set_automation_state("progress_stage", stage)

    def start(self):
        """Starts the autopost automation background loop if not already running."""
        from app.services import db_service

        db_service.set_automation_state("running", "true")
        self._set_progress(db_service, 2, "Initializing Viral Autopost worker...")
        db_service.add_automation_log("Starting Viral Autopost Automation loop...", "INFO")

        if self._thread and self._thread.is_alive():
            db_service.add_automation_log("Autopost Automation loop is already running.", "WARNING")
            return

        self._stop_event.clear()
        self._thread = threading.Thread(target=self._run_loop, daemon=True)
        self._thread.start()
        db_service.add_automation_log("Background viral worker thread started.", "INFO")

    def stop(self):
        """Halts the background loop thread."""
        from app.services import db_service

        db_service.set_automation_state("running", "false")
        db_service.add_automation_log("Stopping Autopost Automation background loop...", "INFO")
        self._stop_event.set()

    def is_running(self) -> bool:
        """Checks if the background loop thread is currently alive and active."""
        from app.services import db_service

        running_state = db_service.get_automation_state("running", "false") == "true"
        thread_alive = self._thread is not None and self._thread.is_alive()
        return running_state and thread_alive

    @staticmethod
    def _score_viral_candidate(video: Dict[str, Any]) -> float:
        """
        Scores a competitor Short from 0-100 using view momentum, engagement rate
        (weighted toward comments), recency, and optimal Shorts duration.
        """
        views = max(int(video.get("views", 0) or 0), 1)
        likes = max(int(video.get("likes", 0) or 0), 0)
        comments = max(int(video.get("comments", 0) or 0), 0)
        duration = int(video.get("duration", 0) or 0)

        # 1. View magnitude (0-40 pts; 10k -> ~20, 1M -> ~35, 10M -> 40)
        view_score = min(max((math.log10(views) - 2.0) * 8.0, 0.0), 40.0)

        # 2. Engagement velocity (0-35 pts; 5%+ weighted engagement gets near max)
        weighted_eng = (likes + comments * 3.0) / views
        eng_score = min(weighted_eng * 500.0, 35.0)

        # 3. Recency boost (0-15 pts)
        recency_score = 6.0
        pub_raw = str(video.get("publishedAt", "") or "")
        if pub_raw and pub_raw != "Recent":
            try:
                pub_dt = datetime.datetime.fromisoformat(pub_raw.replace("Z", "+00:00"))
                age_days = max(
                    (datetime.datetime.now(datetime.timezone.utc) - pub_dt).total_seconds() / 86400.0,
                    0.0,
                )
                if age_days <= 7:
                    recency_score = 15.0
                elif age_days <= 30:
                    recency_score = 12.0
                elif age_days <= 90:
                    recency_score = 8.0
                else:
                    recency_score = 3.0
            except Exception:
                pass
        elif pub_raw == "Recent":
            recency_score = 10.0

        # 4. Optimal Shorts length bonus (0-10 pts for 18-42s)
        duration_score = 5.0
        if 18 <= duration <= 42:
            duration_score = 10.0
        elif 10 <= duration <= 60:
            duration_score = 7.0

        return round(min(view_score + eng_score + recency_score + duration_score, 100.0), 1)

    @staticmethod
    def _infer_style(keyword: str, all_styles: List[str]) -> str:
        kw_lower = keyword.lower()
        if any(w in kw_lower for w in ["kid", "child", "dinosaur", "animal", "pet", "cute", "riddle"]):
            return random.choice(["kids_animation_curiosity", "kids_riddle_challenge"])
        if "geopolitical" in kw_lower or "power shift" in kw_lower:
            return "geopolitical_news"
        if "trading" in kw_lower or "market" in kw_lower or "crypto" in kw_lower:
            return "trading_financial"
        if "meme" in kw_lower or "comedy" in kw_lower or "reaction" in kw_lower:
            return random.choice(["meme_news", "funny_comedy", "meme_reaction"])
        if "psychology" in kw_lower:
            return "psychology_tricks"
        if "mystery" in kw_lower or "secrets" in kw_lower:
            return "dark_mystery"
        return random.choice(all_styles)

    def _get_channel_winners(self) -> List[dict]:
        """Fetches and caches the user's recent Shorts (15-min TTL) for self-learning."""
        from app.services import youtube_service

        now = time.time()
        if self._channel_cache and (now - self._channel_cache_ts) < 900:
            return self._channel_cache

        if not youtube_service.is_authenticated():
            return []

        try:
            stats = youtube_service.get_channel_stats()
            shorts = stats.get("recent_shorts", []) if isinstance(stats, dict) else []
            if shorts:
                self._channel_cache = shorts
                self._channel_cache_ts = now
            return shorts
        except Exception:
            return self._channel_cache

    def _run_loop(self):
        from app.services import db_service

        consecutive_errors = 0
        max_consecutive_errors = 3
        clear_logs_on_exit = False

        while not self._stop_event.is_set():
            if db_service.get_automation_state("running", "false") != "true":
                db_service.add_automation_log("Automation state disabled in database. Terminating worker loop.", "INFO")
                break

            processed_successfully = False
            try:
                processed_successfully = self._execute_automation_step()
                consecutive_errors = 0
            except PermissionError as auth_err:
                db_service.add_automation_log(str(auth_err), "ERROR")
                self.stop()
                break
            except Exception as e:
                consecutive_errors += 1
                err_msg = f"Automation step error ({consecutive_errors}/{max_consecutive_errors}): {str(e)}\n{traceback.format_exc()}"
                db_service.add_automation_log(err_msg, "ERROR")
                if consecutive_errors >= max_consecutive_errors:
                    db_service.add_automation_log("Max consecutive failures reached. Pausing automation bot.", "ERROR")
                    self.stop()
                    break

                backoff = 30 * (2 ** (consecutive_errors - 1))
                db_service.add_automation_log(f"Retrying after transient error in {backoff}s...", "WARNING")
                for _ in range(backoff):
                    if self._stop_event.is_set() or db_service.get_automation_state("running", "false") != "true":
                        break
                    time.sleep(1)
                continue

            if self._stop_event.is_set() or db_service.get_automation_state("running", "false") != "true":
                break

            if processed_successfully:
                self._set_progress(db_service, 100, "Upload complete — console cleared")
                clear_logs_on_exit = True
                self.stop()
                break
            else:
                retry_interval = 15
                db_service.add_automation_log(
                    f"No qualifying viral candidate found. Retrying in {retry_interval} seconds...",
                    "INFO",
                )
                for _ in range(retry_interval):
                    if self._stop_event.is_set() or db_service.get_automation_state("running", "false") != "true":
                        break
                    time.sleep(1)

        if clear_logs_on_exit:
            db_service.clear_automation_logs()
        else:
            db_service.add_automation_log("Autopost Automation background loop terminated.", "INFO")

    def _execute_automation_step(self) -> bool:
        from app.services import ai_service, db_service, video_engine, youtube_service

        db_service.add_automation_log("--- Starting New Viral Autopost Cycle ---", "INFO")

        # 0. Pre-flight YouTube authentication check before spending AI/render compute
        if not youtube_service.is_authenticated():
            self._set_progress(db_service, 0, "Failed: YouTube account not connected")
            raise PermissionError("YouTube account is not authenticated. Connect your channel in Settings before starting Autopost.")

        self._set_progress(db_service, 8, "Analyzing channel winners...")

        # 1. Fetch channel winners for self-learning
        channel_shorts = self._get_channel_winners()
        if channel_shorts:
            db_service.add_automation_log(
                f"Loaded {len(channel_shorts)} channel Shorts for viral pattern self-learning.",
                "INFO",
            )

        # 2. Generate trending keywords informed by channel winners
        self._set_progress(db_service, 15, "Generating trending viral topics...")
        db_service.add_automation_log("Generating trending viral search topics with Gemini AI...", "INFO")
        try:
            keywords = ai_service.generate_trending_keywords(previous_shorts=channel_shorts)
            db_service.add_automation_log(f"Generated viral topics: {', '.join(keywords)}", "INFO")
        except Exception as e:
            db_service.add_automation_log(f"Gemini keyword generation fallback used: {str(e)}", "WARNING")
            keywords = [
                "trending trading market shock",
                "viral meme news internet drama",
                "latest geopolitical news breaking",
                "dark history secrets",
                "dark psychology tricks",
                "mind bending what if scenarios",
            ]

        custom_kw_str = db_service.get_automation_state("keywords", "")
        if custom_kw_str and not custom_kw_str.startswith("✨"):
            custom_list = [k.strip() for k in custom_kw_str.split(",") if k.strip()]
            if custom_list:
                keywords.extend(custom_list)

        random.shuffle(keywords)

        all_styles = list(STYLE_PROFILES.keys())

        # 3. Multi-keyword viral candidate harvesting & composite scoring
        self._set_progress(db_service, 24, "Scanning & scoring viral Shorts...")
        scored_candidates: List[Tuple[float, Dict[str, Any], str]] = []
        scan_keywords = keywords[:4]

        for kw in scan_keywords:
            db_service.add_automation_log(f"Scanning viral Shorts for '{kw}'...", "INFO")
            try:
                competitors = youtube_service.search_competitor_shorts(kw)
            except Exception as e:
                db_service.add_automation_log(f"YouTube search warning for '{kw}': {str(e)}", "WARNING")
                continue

            for comp in competitors:
                vid_id = comp.get("id")
                title = comp.get("title", "")
                desc = comp.get("description", "")
                if not vid_id or not title:
                    continue
                if db_service.is_video_processed(vid_id) or db_service.is_video_processed_by_title_or_desc(title, desc):
                    continue

                score = self._score_viral_candidate(comp)
                scored_candidates.append((score, comp, kw))

        if not scored_candidates:
            db_service.add_automation_log("No unprocessed viral candidates found in this scan batch.", "WARNING")
            return False

        scored_candidates.sort(key=lambda item: item[0], reverse=True)
        best_score, target_video, selected_keyword = scored_candidates[0]
        selected_style = self._infer_style(selected_keyword, all_styles)

        db_service.set_automation_state("last_keyword", selected_keyword)
        db_service.set_automation_state("last_style", selected_style)
        db_service.set_automation_state("last_viral_score", str(best_score))
        db_service.add_automation_log(
            f"Selected top viral candidate (Score: {best_score}/100): '{target_video['title']}' | "
            f"Views: {target_video.get('views', 0):,} | Style: '{selected_style}'",
            "INFO",
        )

        # 4. Generate script & run quality-gate pacing refinement
        self._set_progress(db_service, 40, "Writing & refining viral script...")
        db_service.add_automation_log(f"Writing high-retention script ({selected_style})...", "INFO")
        prompt = (
            f"Create an original, high-retention viral Short inspired by this proven winner: '{target_video['title']}'. "
            f"Context: {target_video.get('description', '')[:300]}. "
            "Deliver a 0-2s scroll-stopping hook, tight storytelling arc, engagement trigger, and seamless infinite-loop ending."
        )

        script_package = ai_service.generate_script(
            topic=prompt,
            previous_shorts=channel_shorts,
            competitor_shorts=[c[1] for c in scored_candidates[:5]],
            style=selected_style,
        )
        script_package = ai_service.refine_script_for_virality(script_package)

        segments_data = []
        full_narration_parts = []
        for seg in script_package.segments:
            segments_data.append({
                "video_description": seg.video_description,
                "pexels_query": seg.pexels_query,
                "animation_details": seg.animation_details,
                "narration": seg.narration,
                "tone": seg.tone,
                "emoji": seg.emoji,
            })
            full_narration_parts.append(seg.narration)

        full_narration = " ".join(full_narration_parts).strip()
        word_count = len(full_narration.split())
        db_service.add_automation_log(
            f"Script ready: '{script_package.title}' ({len(segments_data)} segments, {word_count} words).",
            "INFO",
        )

        # 5. Render video with style-matched voice, subtitle accent, and mood-matched music
        profile = STYLE_PROFILES.get(selected_style, STYLE_PROFILES["dark_mystery"])
        voice = random.choice(profile["voices"])
        highlight_color = profile["highlight"]
        mood_hint = f"{selected_keyword} {profile['mood']}"

        self._set_progress(db_service, 50, "Rendering 9:16 video & subtitles...")
        db_service.add_automation_log(f"Rendering 9:16 video (Voice: {voice}, Accent: {highlight_color})...", "INFO")
        output_file = asyncio.run(
            video_engine.compile_video(
                script_text=full_narration,
                voice=voice,
                pexels_query=mood_hint,
                highlight_color=highlight_color,
                music_path=None,
                music_volume=0.14,
                enable_subscribe=True,
                background_source="pexels",
                visual_prompt="",
                segments=segments_data,
                progress_callback=lambda p: (
                    self._set_progress(db_service, 50 + int(p * 0.35), f"Rendering 9:16 video ({p}%)"),
                    db_service.add_automation_log(f"Render progress: {p}%", "INFO"),
                ),
            )
        )

        self._set_progress(db_service, 88, "Enriching SEO metadata & uploading to YouTube...")
        db_service.add_automation_log(f"Compiled Short: {output_file.name}", "INFO")
        db_service.add_history_entry(output_file.name, script_package.title)

        # 6. Enrich SEO metadata & publish to YouTube
        base_title = script_package.title.strip()
        if "#shorts" not in base_title.lower():
            base_title = f"{base_title[:80]} #shorts"
        final_title = base_title[:98]

        try:
            seo_meta = ai_service.generate_youtube_metadata(
                title=final_title,
                description=script_package.description or selected_keyword,
            )
            merged_tags = list(dict.fromkeys([*(script_package.tags or []), *(seo_meta.tags or []), "shorts", "viral"]))[:15]
            target_category_id = seo_meta.category_id or getattr(script_package, "category_id", "24") or "24"
        except Exception:
            merged_tags = list(dict.fromkeys([*(script_package.tags or []), selected_keyword.replace(" ", ""), "shorts"]))[:15]
            target_category_id = getattr(script_package, "category_id", "24") or "24"

        hashtag_line = " ".join(f"#{t.replace(' ', '')}" for t in merged_tags[:5] if t.strip())
        final_description = f"{script_package.description}\n\n{hashtag_line}".strip()

        db_service.add_automation_log(
            f"Publishing to YouTube: '{final_title}' (Category: {target_category_id}, Tags: {len(merged_tags)})...",
            "INFO",
        )
        upload_result = youtube_service.upload_short(
            video_path=str(output_file),
            title=final_title,
            description=final_description,
            tags=merged_tags,
            privacy_status="public",
            category_id=target_category_id,
        )
        if not upload_result.get("success", False):
            raise RuntimeError(upload_result.get("error", "YouTube upload failed"))

        youtube_video_id = upload_result.get("video_id", "")
        self._set_progress(db_service, 95, "Finalizing auto-like & discussion comment...")
        db_service.mark_history_as_posted(output_file.name, youtube_video_id)
        db_service.set_automation_state("last_title", final_title)
        db_service.set_automation_state("last_youtube_id", youtube_video_id)
        db_service.set_automation_state("last_published_at", datetime.datetime.now().isoformat())
        db_service.add_automation_log(f"Published! YouTube ID: {youtube_video_id}", "INFO")

        if youtube_video_id:
            try:
                youtube_service.like_video(youtube_video_id)
                db_service.add_automation_log(f"Auto-liked Short ({youtube_video_id}).", "INFO")
            except Exception as l_err:
                db_service.add_automation_log(f"Notice: Auto-like failed: {l_err}", "WARNING")

            pinned_q = (getattr(script_package, "pinned_comment", "") or "").strip()
            if not pinned_q or len(pinned_q) < 5:
                pinned_q = (
                    "What was your favorite part? Drop your answer below and subscribe for more!"
                    if "kids" in selected_style
                    else "What are your thoughts on this? Comment below and subscribe for daily Shorts!"
                )
            try:
                youtube_service.post_video_comment(youtube_video_id, pinned_q)
                db_service.add_automation_log(f"Posted discussion comment: '{pinned_q}'", "INFO")
            except Exception as c_err:
                db_service.add_automation_log(f"Notice: Discussion comment failed: {c_err}", "WARNING")

        # 7. Record processed source video to duplicate shield
        db_service.add_processed_video(
            original_youtube_id=target_video["id"],
            original_title=target_video["title"],
            original_description=target_video.get("description", ""),
            regenerated_title=final_title,
            youtube_video_id=youtube_video_id,
        )
        db_service.add_automation_log("Cycle completed and recorded in processed logs.", "INFO")
        return True
