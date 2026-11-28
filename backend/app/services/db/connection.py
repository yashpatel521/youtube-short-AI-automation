import sqlite3
import datetime
from pathlib import Path

DB_PATH = Path(__file__).resolve().parents[4] / "database.db"


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_connection() as conn:
        # 1. Video history table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS video_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT UNIQUE,
                title TEXT,
                created_at TEXT,
                posted INTEGER DEFAULT 0,
                youtube_id TEXT
            )
        """)

        # 2. Jobs status table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS jobs (
                job_id TEXT PRIMARY KEY,
                status TEXT,
                progress INTEGER,
                logs TEXT,
                video_path TEXT,
                video_filename TEXT,
                error TEXT,
                created_at TEXT
            )
        """)

        # 3. Comment Auto-Reply Settings table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS comment_auto_reply_settings (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                is_enabled INTEGER DEFAULT 1,
                check_interval_minutes INTEGER DEFAULT 5,
                ai_tone TEXT DEFAULT 'Enthusiastic & Friendly',
                include_cta INTEGER DEFAULT 1,
                cta_text TEXT DEFAULT 'Thanks for watching! Subscribe for daily viral Shorts!'
            )
        """)

        # 4. Comment Rules table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS comment_rules (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                keyword TEXT,
                reply_mode TEXT DEFAULT 'ai',
                template_text TEXT DEFAULT '',
                is_active INTEGER DEFAULT 1,
                created_at TEXT
            )
        """)

        # 5. Comments History table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS comments_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                comment_id TEXT UNIQUE,
                video_id TEXT,
                video_title TEXT,
                author_name TEXT,
                author_profile_image TEXT,
                comment_text TEXT,
                reply_text TEXT,
                reply_status TEXT DEFAULT 'pending',
                replied_at TEXT,
                rule_id INTEGER,
                error TEXT,
                created_at TEXT
            )
        """)

        # Seed default auto-reply settings if missing
        cursor = conn.execute("SELECT 1 FROM comment_auto_reply_settings WHERE id = 1")
        if not cursor.fetchone():
            conn.execute(
                "INSERT INTO comment_auto_reply_settings (id, is_enabled, check_interval_minutes, ai_tone, include_cta, cta_text) "
                "VALUES (1, 1, 5, 'Enthusiastic & Friendly', 1, 'Thanks for watching! Subscribe for daily viral Shorts!')"
            )

        # Seed initial sample rules if empty
        cursor = conn.execute("SELECT 1 FROM comment_rules LIMIT 1")
        if not cursor.fetchone():
            now = datetime.datetime.now().isoformat()
            conn.execute(
                "INSERT INTO comment_rules (name, keyword, reply_mode, template_text, is_active, created_at) "
                "VALUES (?, ?, ?, ?, 1, ?)",
                (
                    "Part 2 Request",
                    "part 2",
                    "template",
                    "Part 2 is coming out tomorrow! Make sure you subscribe and turn on notifications so you don't miss it!",
                    now,
                ),
            )
            conn.execute(
                "INSERT INTO comment_rules (name, keyword, reply_mode, template_text, is_active, created_at) "
                "VALUES (?, ?, ?, ?, 1, ?)",
                (
                    "Video Creation Query",
                    "how to make",
                    "template",
                    "We generated this Short using Helios AI Studio! Subscribe for more daily Shorts.",
                    now,
                ),
            )

        # 6. Autopost automation state table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS automation_state (
                key TEXT PRIMARY KEY,
                value TEXT
            )
        """)

        # 7. Autopost automation logs table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS automation_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                log_text TEXT,
                level TEXT DEFAULT 'INFO',
                created_at TEXT
            )
        """)

        # 8. Autopost processed videos table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS automation_processed_videos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                original_youtube_id TEXT UNIQUE,
                original_title TEXT,
                original_description TEXT,
                regenerated_title TEXT,
                youtube_video_id TEXT,
                processed_at TEXT
            )
        """)

        conn.commit()


def reset_db_connections():
    with get_connection() as conn:
        for table in [
            "video_history",
            "jobs",
            "viral_ideas",
            "quality_reviews",
            "scheduled_uploads",
            "scenes",
            "chapters",
            "stories",
            "comment_auto_reply_settings",
            "comment_rules",
            "comments_history",
            "automation_state",
            "automation_logs",
            "automation_processed_videos",
        ]:
            conn.execute(f"DROP TABLE IF EXISTS {table}")
        conn.commit()
    init_db()
