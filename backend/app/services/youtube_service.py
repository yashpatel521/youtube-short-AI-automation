import os
import json
from typing import List, Optional, Dict, Any
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from google_auth_oauthlib.flow import Flow
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request

from app.config import CLIENT_SECRETS_FILE, TOKEN_FILE, YOUTUBE_CATEGORIES, TEMP_DIR

# YouTube API Scopes required for analytics and uploading
SCOPES = [
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.force-ssl"
]

class YouTubeService:
    def __init__(self):
        self.credentials = self.load_credentials()
        self.code_verifier = None

    def load_credentials(self) -> Optional[Credentials]:
        """Loads saved OAuth2 credentials from token.json."""
        if not TOKEN_FILE.exists():
            return None
        try:
            creds = Credentials.from_authorized_user_file(str(TOKEN_FILE), SCOPES)
            if creds and creds.expired and creds.refresh_token:
                creds.refresh(Request())
                self.save_credentials(creds)
            return creds
        except Exception as e:
            print(f"Error loading credentials: {e}")
            return None

    def save_credentials(self, credentials: Credentials) -> None:
        """Saves OAuth2 credentials to token.json."""
        with open(TOKEN_FILE, "w") as f:
            f.write(credentials.to_json())
        self.credentials = credentials

    def is_authenticated(self) -> bool:
        """Returns True if user has valid authenticated credentials."""
        self.credentials = self.load_credentials()
        return self.credentials is not None

    def get_auth_url(self, success_redirect_uri: str) -> str:
        """Generates the authorization URL for Google OAuth2."""
        if not CLIENT_SECRETS_FILE.exists():
            raise FileNotFoundError(
                "client_secrets.json is missing! Please download it from Google Cloud Console "
                "and save it in the backend directory."
            )
        
        flow = Flow.from_client_secrets_file(
            str(CLIENT_SECRETS_FILE),
            scopes=SCOPES,
            redirect_uri=success_redirect_uri
        )
        auth_url, _ = flow.authorization_url(
            access_type="offline",
            include_granted_scopes="true",
            prompt="consent"
        )
        # Store code_verifier in memory for stateless verification during callback
        self.code_verifier = flow.code_verifier
        return auth_url

    def fetch_token_from_code(self, code: str, success_redirect_uri: str) -> None:
        """Exchanges authorization code for an OAuth2 token."""
        flow = Flow.from_client_secrets_file(
            str(CLIENT_SECRETS_FILE),
            scopes=SCOPES,
            redirect_uri=success_redirect_uri
        )
        # Pass the stored code verifier to exchange for tokens
        flow.fetch_token(code=code, code_verifier=self.code_verifier)
        self.save_credentials(flow.credentials)

    def get_client(self):
        """Returns an authenticated YouTube Data API client."""
        if not self.is_authenticated():
            raise PermissionError("YouTube client is not authenticated. Please run OAuth flow.")
        return build("youtube", "v3", credentials=self.credentials)

    def get_channel_stats(self) -> Dict[str, Any]:
        """Fetches current channel statistics and past Shorts performance."""
        try:
            youtube = self.get_client()

            # 1. Get channel basic info
            channels_response = youtube.channels().list(
                part="snippet,statistics,contentDetails",
                mine=True
            ).execute()

            if not channels_response.get("items"):
                return {"error": "No channel found."}

            channel_item = channels_response["items"][0]
            channel_id = channel_item["id"]
            title = channel_item["snippet"]["title"]
            custom_url = channel_item["snippet"].get("customUrl", "")
            thumbnail = channel_item["snippet"]["thumbnails"]["default"]["url"]
            stats = channel_item["statistics"]

            subscribers = int(stats.get("subscriberCount", 0))
            views = int(stats.get("viewCount", 0))
            video_count = int(stats.get("videoCount", 0))

            # 2. Fetch recent videos to extract Shorts
            # Find the uploads playlist ID
            uploads_playlist_id = channel_item["contentDetails"]["relatedPlaylists"]["uploads"]

            playlist_items_response = youtube.playlistItems().list(
                part="snippet,contentDetails",
                playlistId=uploads_playlist_id,
                maxResults=20
            ).execute()

            video_ids = [
                item["contentDetails"]["videoId"]
                for item in playlist_items_response.get("items", [])
            ]

            shorts = []
            if video_ids:
                # Get full video details (durations and stats)
                videos_response = youtube.videos().list(
                    part="snippet,statistics,contentDetails,status",
                    id=",".join(video_ids)
                ).execute()

                categories_map = YOUTUBE_CATEGORIES.copy()
                try:
                    categories_res = youtube.videoCategories().list(
                        part="snippet",
                        regionCode="US"
                    ).execute()
                    for cat in categories_res.get("items", []):
                        categories_map[cat["id"]] = cat["snippet"]["title"]
                except Exception as e:
                    print(f"Error fetching YouTube categories dynamically: {e}")

                for item in videos_response.get("items", []):
                    # We classify a video as a Short if it is less than 65 seconds
                    # Duration format is ISO 8601 (e.g., PT23S, PT1M5S)
                    duration_str = item["contentDetails"]["duration"]
                    
                    # Basic parser for duration
                    seconds = 0
                    if "M" in duration_str:
                        parts = duration_str.split("M")
                        minutes = int(parts[0].replace("PT", ""))
                        seconds += minutes * 60
                        if "S" in parts[1]:
                            seconds += int(parts[1].replace("S", ""))
                    elif "S" in duration_str:
                        seconds += int(duration_str.replace("PT", "").replace("S", ""))

                    # Add video to list if it fits the Shorts criteria
                    if seconds <= 65:
                        cat_id = item["snippet"].get("categoryId", "24")
                        status_info = item.get("status", {})
                        content_details = item.get("contentDetails", {})
                        region_restriction = content_details.get("regionRestriction", {})
                        is_restricted = "blocked" in region_restriction or "allowed" in region_restriction
                        
                        shorts.append({
                            "id": item["id"],
                            "title": item["snippet"]["title"],
                            "description": item["snippet"]["description"],
                            "publishedAt": item["snippet"]["publishedAt"],
                            "views": int(item["statistics"].get("viewCount", 0)),
                            "likes": int(item["statistics"].get("likeCount", 0)),
                            "comments": int(item["statistics"].get("commentCount", 0)),
                            "duration": seconds,
                            "tags": item["snippet"].get("tags", []),
                            "category_id": cat_id,
                            "category_name": categories_map.get(cat_id, "Entertainment"),
                            "upload_status": status_info.get("uploadStatus"),
                            "rejection_reason": status_info.get("rejectionReason"),
                            "region_restricted": is_restricted,
                            "licensed_content": content_details.get("licensedContent", False)
                        })

            return {
                "channel_id": channel_id,
                "title": title,
                "custom_url": custom_url,
                "thumbnail": thumbnail,
                "subscribers": subscribers,
                "views": views,
                "video_count": video_count,
                "recent_shorts": shorts[:10]  # Return top 10 recent shorts
            }

        except Exception as e:
            return {"error": f"Failed to fetch channel statistics: {str(e)}"}

    def fetch_all_channel_shorts(self, max_results: int = 500) -> List[Dict[str, Any]]:
        """Fetches ALL uploaded Shorts on the user's YouTube channel with full pagination."""
        if not self.is_authenticated():
            print("[YouTube Service] Not authenticated. Returning empty shorts list.")
            return []

        try:
            youtube = self.get_client()
            channels_response = youtube.channels().list(part="contentDetails", mine=True).execute()
            if not channels_response.get("items"):
                return []

            uploads_playlist_id = channels_response["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
            
            video_ids = []
            next_page_token = None
            
            while len(video_ids) < max_results:
                res = youtube.playlistItems().list(
                    part="contentDetails",
                    playlistId=uploads_playlist_id,
                    maxResults=min(50, max_results - len(video_ids)),
                    pageToken=next_page_token
                ).execute()
                
                items = res.get("items", [])
                for item in items:
                    video_ids.append(item["contentDetails"]["videoId"])
                    
                next_page_token = res.get("nextPageToken")
                if not next_page_token:
                    break

            if not video_ids:
                return []

            shorts = []
            # Process in chunks of 50 for videos().list API
            for i in range(0, len(video_ids), 50):
                chunk = video_ids[i:i+50]
                videos_response = youtube.videos().list(
                    part="snippet,statistics,contentDetails,status",
                    id=",".join(chunk)
                ).execute()

                for item in videos_response.get("items", []):
                    duration_str = item["contentDetails"]["duration"]
                    seconds = 0
                    if "M" in duration_str:
                        parts = duration_str.split("M")
                        minutes = int(parts[0].replace("PT", ""))
                        seconds += minutes * 60
                        if "S" in parts[1]:
                            seconds += int(parts[1].replace("S", ""))
                    elif "S" in duration_str:
                        seconds += int(duration_str.replace("PT", "").replace("S", ""))

                    thumbs = item["snippet"].get("thumbnails", {})
                    thumb_url = (
                        thumbs.get("maxres", {}).get("url") or
                        thumbs.get("high", {}).get("url") or
                        thumbs.get("medium", {}).get("url") or
                        thumbs.get("default", {}).get("url", "")
                    )

                    status_info = item.get("status", {})
                    privacy = status_info.get("privacyStatus", "public")

                    shorts.append({
                        "id": item["id"],
                        "title": item["snippet"]["title"],
                        "description": item["snippet"]["description"],
                        "publishedAt": item["snippet"]["publishedAt"],
                        "published_at": item["snippet"]["publishedAt"],
                        "views": int(item["statistics"].get("viewCount", 0)),
                        "likes": int(item["statistics"].get("likeCount", 0)),
                        "comments": int(item["statistics"].get("commentCount", 0)),
                        "duration": seconds,
                        "privacy": privacy,
                        "thumbnail": thumb_url,
                        "tags": item["snippet"].get("tags", []),
                        "categoryId": item["snippet"].get("categoryId", "24")
                    })

            return shorts
        except Exception as e:
            print(f"[YouTube Service] Error fetching all channel shorts: {e}")
            return []

    def search_public_shorts(self, keyword: str) -> List[Dict[str, Any]]:
        """Scrapes public YouTube search results for Shorts without needing OAuth."""
        import requests
        import re
        import json
        import urllib.parse
        
        url = f"https://www.youtube.com/results?search_query={urllib.parse.quote(keyword)}+shorts"
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9"
        }
        
        try:
            r = requests.get(url, headers=headers, timeout=10)
            if r.status_code != 200:
                return []
                
            # Search for ytInitialData JSON
            match = re.search(r"ytInitialData\s*=\s*({.*?});", r.text)
            if not match:
                match = re.search(r"var ytInitialData\s*=\s*({.*?});", r.text)
                
            if not match:
                return []
                
            data = json.loads(match.group(1))
            videos = []
            
            # Helper to recursively find videoRenderer items
            def find_videos(obj):
                if isinstance(obj, dict):
                    if "videoRenderer" in obj:
                        vr = obj["videoRenderer"]
                        video_id = vr.get("videoId", "")
                        title = vr.get("title", {}).get("runs", [{}])[0].get("text", "")
                        
                        views_text = vr.get("viewCountText", {}).get("simpleText", "0 views")
                        views = 0
                        digits = re.sub(r'[^\d]', '', views_text)
                        if digits:
                            views = int(digits)
                            
                        desc = ""
                        desc_runs = vr.get("detailedMetadataSnippets", [{}])[0].get("snippetText", {}).get("runs", [])
                        if desc_runs:
                            desc = "".join([run.get("text", "") for run in desc_runs])
                        else:
                            desc = "".join([run.get("text", "") for run in vr.get("descriptionSnippet", {}).get("runs", [])])
                            
                        # Format publishedTimeText
                        pub_time = "Recent"
                        if "publishedTimeText" in vr:
                            pub_time = vr["publishedTimeText"].get("simpleText", "Recent")
                            
                        videos.append({
                            "id": video_id,
                            "title": title,
                            "views": views,
                            "likes": int(views * 0.04), # Estimate likes
                            "comments": int(views * 0.002), # Estimate comments
                            "publishedAt": pub_time,
                            "description": desc,
                            "tags": [keyword]
                        })
                    else:
                        for k, v in obj.items():
                            find_videos(v)
                elif isinstance(obj, list):
                    for item in obj:
                        find_videos(item)
                        
            find_videos(data)
            return videos[:10]
            
        except Exception as e:
            print(f"Error scraping public search: {e}")
            return []

    @staticmethod
    def _parse_iso_duration(duration_str: str) -> int:
        """Parses an ISO-8601 duration string (e.g. 'PT28S', 'PT1M5S') into seconds."""
        seconds = 0
        if not duration_str:
            return 0
        if "M" in duration_str:
            parts = duration_str.split("M")
            try:
                seconds += int(parts[0].replace("PT", "")) * 60
                if "S" in parts[1]:
                    seconds += int(parts[1].replace("S", ""))
            except ValueError:
                return 0
        elif "S" in duration_str:
            try:
                seconds += int(duration_str.replace("PT", "").replace("S", ""))
            except ValueError:
                return 0
        return seconds

    def search_competitor_shorts(self, keyword: str) -> List[Dict[str, Any]]:
        """
        Searches YouTube for recent, high-performing Shorts matching `keyword`.
        Prefers recent viral Shorts (<= 65s) published in the last 90 days, falling
        back to all-time high-view Shorts and public search if needed.
        """
        if not self.is_authenticated():
            print("OAuth not active. Falling back to public search scraper...")
            return self.search_public_shorts(keyword)

        try:
            youtube = self.get_client()
            published_after = (
                datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=90)
            ).strftime("%Y-%m-%dT%H:%M:%SZ")

            search_response = youtube.search().list(
                part="snippet",
                q=f"{keyword} #shorts",
                type="video",
                videoDuration="short",
                publishedAfter=published_after,
                maxResults=12,
                order="viewCount",
            ).execute()

            video_ids = [
                item["id"]["videoId"]
                for item in search_response.get("items", [])
                if item.get("id", {}).get("videoId")
            ]

            # Fall back to broader search if recent 90-day window has too few hits
            if len(video_ids) < 3:
                fallback_response = youtube.search().list(
                    part="snippet",
                    q=f"{keyword} shorts",
                    type="video",
                    videoDuration="short",
                    maxResults=12,
                    order="viewCount",
                ).execute()
                for item in fallback_response.get("items", []):
                    vid = item.get("id", {}).get("videoId")
                    if vid and vid not in video_ids:
                        video_ids.append(vid)

            competitors = []
            if video_ids:
                videos_response = youtube.videos().list(
                    part="snippet,statistics,contentDetails",
                    id=",".join(video_ids[:15]),
                ).execute()

                for item in videos_response.get("items", []):
                    duration_sec = self._parse_iso_duration(
                        item.get("contentDetails", {}).get("duration", "")
                    )
                    # Exclude non-Short videos longer than 65s when duration is known
                    if duration_sec > 65:
                        continue

                    competitors.append({
                        "id": item["id"],
                        "title": item["snippet"]["title"],
                        "description": item["snippet"]["description"],
                        "publishedAt": item["snippet"]["publishedAt"],
                        "duration": duration_sec,
                        "views": int(item["statistics"].get("viewCount", 0)),
                        "likes": int(item["statistics"].get("likeCount", 0)),
                        "comments": int(item["statistics"].get("commentCount", 0)),
                        "tags": item["snippet"].get("tags", []),
                    })
            return competitors

        except Exception as e:
            print(f"Competitor API search error: {e}. Falling back to scraper...")
            return self.search_public_shorts(keyword)

    def upload_short(
        self,
        video_path: str,
        title: str,
        description: str,
        tags: List[str],
        privacy_status: str = "public",
        category_id: Optional[str] = None,
        playlist_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Uploads a video file directly to YouTube and sets tags / Shorts metadata.
        """
        if not os.path.exists(video_path):
            raise FileNotFoundError(f"Video file not found: {video_path}")

        try:
            youtube = self.get_client()

            body = {
                "snippet": {
                    "title": title,
                    "description": f"{description}\n\n#shorts",
                    "tags": tags,
                    "categoryId": category_id or "22"
                },
                "status": {
                    "privacyStatus": privacy_status or "public",
                    "selfDeclaredMadeForKids": False
                }
            }

            media = MediaFileUpload(
                video_path,
                chunksize=1024 * 1024,
                resumable=True,
                mimetype="video/mp4"
            )

            request = youtube.videos().insert(
                part="snippet,status",
                body=body,
                media_body=media
            )

            response = None
            while response is None:
                status, response = request.next_chunk()
                if status:
                    print(f"Uploaded {int(status.progress() * 100)}%")

            video_id = response["id"]

            return {
                "success": True,
                "video_id": video_id,
                "title": response["snippet"]["title"],
                "privacy": response["status"]["privacyStatus"]
            }

        except Exception as e:
            return {"success": False, "error": f"Failed to upload video: {str(e)}"}

    def fetch_channel_comments(self, max_results: int = 50) -> List[Dict[str, Any]]:
        """Fetches top-level comments across channel videos via YouTube Data API v3."""
        if not self.is_authenticated():
            print("[YouTube Service] Not authenticated. Returning realistic sample comments.")
            return self._get_sample_comments()

        try:
            youtube = self.get_client()
            channels_res = youtube.channels().list(mine=True, part="id").execute()
            if not channels_res.get("items"):
                return self._get_sample_comments()
            
            channel_id = channels_res["items"][0]["id"]

            response = youtube.commentThreads().list(
                part="snippet,replies",
                allThreadsRelatedToChannelId=channel_id,
                maxResults=max_results,
                textFormat="plainText"
            ).execute()

            items = response.get("items", [])
            comments = []
            video_ids = list(set([item["snippet"]["videoId"] for item in items if "snippet" in item and "videoId" in item["snippet"]]))
            
            video_titles = {}
            if video_ids:
                try:
                    v_res = youtube.videos().list(
                        part="snippet",
                        id=",".join(video_ids[:50])
                    ).execute()
                    for v in v_res.get("items", []):
                        video_titles[v["id"]] = v["snippet"]["title"]
                except Exception as e:
                    print(f"Error fetching video titles for comments: {e}")

            for item in items:
                top = item["snippet"]["topLevelComment"]["snippet"]
                cid = item["snippet"]["topLevelComment"]["id"]
                vid = item["snippet"]["videoId"]
                
                # Check if channel owner already replied in thread
                replies = item.get("replies", {}).get("comments", [])
                has_owner_reply = any(
                    r["snippet"].get("authorChannelId", {}).get("value") == channel_id
                    for r in replies
                )

                comments.append({
                    "comment_id": cid,
                    "video_id": vid,
                    "video_title": video_titles.get(vid, "YouTube Short"),
                    "author_name": top.get("authorDisplayName", "Anonymous"),
                    "author_profile_image": top.get("authorProfileImageUrl", ""),
                    "comment_text": top.get("textDisplay", ""),
                    "published_at": top.get("publishedAt", ""),
                    "like_count": int(top.get("likeCount", 0)),
                    "total_reply_count": int(item["snippet"].get("totalReplyCount", 0)),
                    "has_owner_reply": has_owner_reply
                })

            return comments if comments else self._get_sample_comments()
        except Exception as e:
            print(f"[YouTube Service] Error fetching comments from API: {e}. Falling back to sample comments.")
            return self._get_sample_comments()

    def post_comment_reply(self, comment_id: str, reply_text: str) -> Dict[str, Any]:
        """Posts a reply to a top-level comment using YouTube Data API v3."""
        if not self.is_authenticated() or comment_id.startswith("mock_"):
            print(f"[YouTube Service] Mock replying to comment {comment_id}: '{reply_text}'")
            return {"success": True, "reply_id": f"reply_mock_{comment_id}"}

        try:
            youtube = self.get_client()
            response = youtube.comments().insert(
                part="snippet",
                body={
                    "snippet": {
                        "parentId": comment_id,
                        "textOriginal": reply_text
                    }
                }
            ).execute()
            return {"success": True, "reply_id": response.get("id")}
        except Exception as e:
            print(f"[YouTube Service] Error posting comment reply: {e}")
            return {"success": False, "error": str(e)}

    def _get_sample_comments(self) -> List[Dict[str, Any]]:
        """Returns realistic sample comments for testing and offline demo mode."""
        return [
            {
                "comment_id": "mock_comment_101",
                "video_id": "short_dark_history_1",
                "video_title": "5 Creepy Dark History Facts You Never Learned in School 🤫",
                "author_name": "Alex Carter",
                "author_profile_image": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&q=80",
                "comment_text": "Bro part 2 when??? This history fact at the end blew my mind! 🔥",
                "published_at": "2026-08-19T10:15:00Z",
                "like_count": 42,
                "total_reply_count": 0,
                "has_owner_reply": False
            },
            {
                "comment_id": "mock_comment_102",
                "video_id": "short_psychology_2",
                "video_title": "Dark Psychology Hack to Know if Someone is Lying 🧠",
                "author_name": "Sarah Miller",
                "author_profile_image": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80",
                "comment_text": "how to make videos like this? What AI program do you use?",
                "published_at": "2026-08-19T09:30:00Z",
                "like_count": 19,
                "total_reply_count": 0,
                "has_owner_reply": False
            },
            {
                "comment_id": "mock_comment_103",
                "video_id": "short_would_you_rather_3",
                "video_title": "Would You Rather: Infinite Wealth or 100 Years in Space? 🚀",
                "author_name": "David Chen",
                "author_profile_image": "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=80&q=80",
                "comment_text": "Definitely Option A! Infinite wealth lets me build my own spaceship anyway 😂",
                "published_at": "2026-08-19T08:45:00Z",
                "like_count": 88,
                "total_reply_count": 0,
                "has_owner_reply": False
            },
            {
                "comment_id": "mock_comment_104",
                "video_id": "short_reddit_twist_4",
                "video_title": "My Roommate Kept Leaving Notes Until I Found This Under the Floorboards 😱",
                "author_name": "Elena Rostova",
                "author_profile_image": "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=80&q=80",
                "comment_text": "Subscribed! Can you make one about mysterious ocean creatures next please?",
                "published_at": "2026-08-19T07:10:00Z",
                "like_count": 15,
                "total_reply_count": 0,
                "has_owner_reply": False
            },
            {
                "comment_id": "mock_comment_105",
                "video_id": "short_sci_fi_5",
                "video_title": "What If Jupiter Suddenly Disappeared From Our Solar System? 🌌",
                "author_name": "Marcus Vance",
                "author_profile_image": "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=80&q=80",
                "comment_text": "Is this scientific fact or just hypothetical speculation? Great video overall!",
                "published_at": "2026-08-19T06:20:00Z",
                "like_count": 31,
                "total_reply_count": 0,
                "has_owner_reply": False
            }
        ]

    def delete_live_video(self, video_id: str) -> Dict[str, Any]:
        """Permanently deletes a video from the user's YouTube channel via API."""
        if not self.is_authenticated() or video_id.startswith("mock_"):
            print(f"[YouTube Service] Mock deleting live video ID: {video_id}")
            return {"success": True, "message": f"Mock deleted video {video_id}"}

        try:
            youtube = self.get_client()
            youtube.videos().delete(id=video_id).execute()
            print(f"[YouTube Service] Successfully deleted live video {video_id} from YouTube.")
            return {"success": True, "message": f"Video {video_id} permanently deleted from YouTube."}
        except Exception as e:
            print(f"[YouTube Service] Error deleting live video {video_id}: {e}")
            return {"success": False, "error": str(e)}

    def post_video_comment(self, video_id: str, comment_text: str) -> Dict[str, Any]:
        """
        Posts a top-level engagement/discussion comment to a YouTube video.
        Used to stimulate discussion, increase comment count, and keep viewers looping the video.
        """
        if not comment_text or not video_id:
            return {"success": False, "reason": "empty video_id or comment"}

        if not self.is_authenticated() or video_id.startswith("mock_"):
            try:
                print(f"[YouTube Service] Mock posted comment to {video_id}: '{comment_text}'")
            except Exception:
                safe_text = comment_text.encode('ascii', 'backslashreplace').decode('ascii')
                print(f"[YouTube Service] Mock posted comment to {video_id}: '{safe_text}'")
            return {"success": True, "mock": True, "video_id": video_id, "comment": comment_text}

        try:
            youtube = self.get_client()
            body = {
                "snippet": {
                    "videoId": video_id,
                    "topLevelComment": {
                        "snippet": {
                            "textOriginal": comment_text
                        }
                    }
                }
            }
            res = youtube.commentThreads().insert(
                part="snippet",
                body=body
            ).execute()
            comment_id = res.get("id")
            print(f"[YouTube Service] Successfully posted discussion comment (ID: {comment_id}) on {video_id}")
            return {"success": True, "comment_id": comment_id, "comment": comment_text}
        except Exception as e:
            try:
                print(f"[YouTube Service] Failed to post comment to {video_id}: {e}")
            except Exception:
                pass
            return {"success": False, "error": str(e)}

    def like_video(self, video_id: str) -> Dict[str, Any]:
        """
        Likes a YouTube video via YouTube Data API (videos().rate).
        Gives the uploaded Short its first like automatically to boost early engagement signals.
        """
        if not video_id:
            return {"success": False, "reason": "empty video_id"}

        if not self.is_authenticated() or video_id.startswith("mock_"):
            print(f"[YouTube Service] Mock liked video ID: {video_id}")
            return {"success": True, "mock": True, "video_id": video_id}

        try:
            youtube = self.get_client()
            youtube.videos().rate(id=video_id, rating="like").execute()
            print(f"[YouTube Service] Successfully liked video {video_id}")
            return {"success": True, "video_id": video_id}
        except Exception as e:
            print(f"[YouTube Service] Failed to like video {video_id}: {e}")
            return {"success": False, "error": str(e)}




