from typing import Optional, List
from pydantic import BaseModel


class AutoGeneratePostRequest(BaseModel):
    prompt_query: str
    idea_title: str


class SettingsRequest(BaseModel):
    gemini_api_key: Optional[str] = None
    pexels_api_key: Optional[str] = None
    replicate_api_token: Optional[str] = None
    youtube_client_id: Optional[str] = None
    youtube_client_secret: Optional[str] = None


class SuggestionRequest(BaseModel):
    gemini_key: Optional[str] = None
    previous_shorts: Optional[List[dict]] = None
    competitor_shorts: Optional[List[dict]] = None


class CommentSettingsRequest(BaseModel):
    is_enabled: Optional[bool] = None
    check_interval_minutes: Optional[int] = None
    ai_tone: Optional[str] = None
    include_cta: Optional[bool] = None
    cta_text: Optional[str] = None


class CommentRuleRequest(BaseModel):
    name: str
    keyword: str
    reply_mode: str = "ai"  # "ai", "template", "ai_with_cta"
    template_text: Optional[str] = ""
    is_active: bool = True


class CommentReplyPostRequest(BaseModel):
    comment_id: str
    reply_text: str
    rule_id: Optional[int] = None


class GenerateAIReplyRequest(BaseModel):
    comment_text: str
    video_title: str
    tone: Optional[str] = "Enthusiastic & Friendly"
    cta_text: Optional[str] = None
