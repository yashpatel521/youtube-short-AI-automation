from typing import List, Optional, Dict, Any
import json
from pydantic import BaseModel, Field
from google import genai
from google.genai import types
from app.config import GEMINI_API_KEY

class CommentReplyResponse(BaseModel):
    reply_text: str = Field(description="A concise, highly engaging, YouTube comment reply under 200 characters with relevant emojis.")
    sentiment: str = Field(description="Estimated sentiment of the original comment: Positive, Neutral, Negative, Question, or Request.")

class VideoMetadataResponse(BaseModel):
    tags: List[str] = Field(description="A list of 10 to 15 optimized, search-friendly tags/keywords for this YouTube Short.")
    category_id: str = Field(description="The numeric YouTube Category ID (e.g., '28' for Science & Technology, '27' for Education, '24' for Entertainment, '22' for People & Blogs, etc.) that best fits the video content.")

class TrendingKeywordsResponse(BaseModel):
    keywords: List[str] = Field(description="List of 5 trending viral search keywords/topics for YouTube Shorts.")

# Define the structured output schemas
class ScriptSegment(BaseModel):
    video_description: str = Field(description="A descriptive summary of the video visuals for this segment.")
    pexels_query: str = Field(description="A simple 2-3 word search query for a realistic stock video matching this segment (e.g. 'rocket launch', 'laptop coding', 'person smiling').")
    animation_details: str = Field(description="Detailed frame-by-frame description of caption animations, camera movements, overlays, or special effects for this segment.")
    narration: str = Field(description="The exact spoken text/script to narrate in this segment. Keep it punchy.")
    tone: str = Field(description="The recommended voice tone, pace, or mood of narration (e.g. energetic, dramatic whisper, bold statement, cinematic).")
    emoji: str = Field(description="Name of the emoji (e.g., 'fire', 'rocket', 'brain', 'money', 'warning', 'check', 'graph') to float on screen during this segment, or empty string.")


class ScriptPackage(BaseModel):
    analysis_reasoning: str = Field(description="Brief reasoning of why this script layout was chosen based on the competitive data.")
    title: str = Field(description="An attention-grabbing, highly-clickable Short title (under 50 chars) incorporating high-ranking keywords and ending with #shorts #viral.")
    description: str = Field(description="Short description optimized for YouTube SEO containing keywords and relevant hashtags.")
    tags: List[str] = Field(description="List of 5-10 high-search-volume tags.")
    category_id: str = Field(default="24", description="Numeric YouTube Category ID: '23' (Comedy), '24' (Entertainment), '27' (Education), '28' (Science & Tech), or '25' (News & Politics).")
    pinned_comment: str = Field(default="", description="A captivating discussion-starter, dilemma question, or debate starter designed to be pinned in comments to force viewers to engage and comment.")
    segments: List[ScriptSegment] = Field(description="The sequential segments of the Short (5 to 7 rapid segments, 2.5-3.5s each). Spoken word count across all segments combined (narration fields) must strictly be between 50 and 70 words to guarantee a 20-30 second video.")

class ShortIdea(BaseModel):
    title: str = Field(description="A highly clickable, viral title for the suggested Short (under 50 chars)")
    concept: str = Field(description="The core lesson, premise, or concept of the suggested video")
    hook: str = Field(description="The opening 2-second hook line to stop the scroll")
    rationale: str = Field(description="Why this idea is suggested based on data performance or competitor patterns")
    prompt_query: str = Field(description="A simple topic keyword representation suitable for the video studio prompt, e.g., 'python else statement trick'")


class IdeaList(BaseModel):
    suggestions: List[ShortIdea] = Field(description="List of suggested viral video concepts")


class AIService:
    def __init__(self):
        self.client = None
        if GEMINI_API_KEY:
            self.client = genai.Client(api_key=GEMINI_API_KEY)

    def _get_client(self, override_key: Optional[str] = None):
        import os
        key = override_key or os.getenv("GEMINI_API_KEY") or GEMINI_API_KEY
        if key:
            return genai.Client(api_key=key)
        return self.client

    def generate_script(
        self,
        topic: str,
        previous_shorts: List[dict] = [],
        competitor_shorts: List[dict] = [],
        style: str = "dark_mystery",
        api_key_override: Optional[str] = None
    ) -> ScriptPackage:
        """
        Generates a viral script package based on competitor research, channel history, and viral format style.
        """
        client = self._get_client(api_key_override)
        if not client:
            raise ValueError("Gemini API key is not configured. Please add it to your settings or .env file.")

        # Prepare context summaries
        prev_context = ""
        if previous_shorts:
            prev_context = "My previous Shorts performance:\n"
            for s in previous_shorts[:10]:
                prev_context += f"- Title: '{s.get('title')}' | Views: {s.get('views', 0)} | Likes: {s.get('likes', 0)}\n"
        else:
            prev_context = "No previous Shorts data available. This is a fresh channel.\n"

        comp_context = ""
        if competitor_shorts:
            comp_context = "Top viral competitor Shorts in this niche:\n"
            for s in competitor_shorts[:10]:
                comp_context += f"- Title: '{s.get('title')}' | Views: {s.get('views', 0)} | Description: {s.get('description', '')[:100]}... | Tags: {', '.join(s.get('tags', []))}\n"
        else:
            comp_context = "No competitor Shorts data provided. Focus on industry-standard viral hooks.\n"

        style_instructions = {
            "dark_mystery": (
                "FORMAT: Dark History & Eerie Unsolved Mysteries (Category ID: '24').\n"
                "Focus on chilling, eerie, or unexplained historical events, secret files, or ancient mysteries.\n"
                "HOOK (0-2s): Must evoke instant chills or curiosity gap (e.g. 'What divers found chained beneath this abandoned lighthouse was never meant to be uncovered...').\n"
                "PACING: 5 to 7 rapid visual segments (2.5-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Shocking revelation or dilemma ('Hit like if this gave you chills').\n"
                "INFINITE LOOP ENDING: The closing sentence of the final segment MUST connect seamlessly and grammatically back into the opening hook line to produce infinite rewatch loops.\n"
                "PINNED COMMENT: A chilling debate or moral question to provoke debates in the comments.\n"
                "SUBSCRIBER CTA: High-converting CTA ('Subscribe to uncover the forbidden truth daily.')."
            ),
            "psychology_tricks": (
                "FORMAT: Dark Psychology Hacks & Mind Games (Category ID: '27').\n"
                "Focus on subconscious tricks, body language reading, or dark psychological hacks.\n"
                "HOOK (0-2s): Direct viewer challenge (e.g. 'If someone looks at your lips while talking, do NOT ignore it. Here is the secret reason why...').\n"
                "PACING: 5 to 7 rapid visual segments (2.5-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Mind-bending psychological truth ('Drop a like if you've noticed someone do this to you').\n"
                "INFINITE LOOP ENDING: The closing sentence must link directly back into the opening hook line for endless replays.\n"
                "PINNED COMMENT: Ask viewers if they have ever caught someone using this hack.\n"
                "SUBSCRIBER CTA: 'Subscribe to master human psychology before they use it on you.'"
            ),
            "would_you_rather": (
                "FORMAT: High-Stakes Impossible Dilemmas & Would You Rather (Category ID: '24').\n"
                "Focus on 2 extreme survival choices or psychological dilemmas (Scenario A vs Scenario B).\n"
                "HOOK (0-2s): High-stakes survival hook (e.g. '99% of people pick the wrong door and perish. Door 1 vs Door 2. Which do you choose?').\n"
                "PACING: 5 to 7 rapid visual segments (2.5-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Intense choice stakes ('Like the video if you'd choose option B to survive').\n"
                "INFINITE LOOP ENDING: The ending line must bridge right back into the opening dilemma hook.\n"
                "PINNED COMMENT: 'Drop your choice: Option 1 or Option 2? Only 1% survive!'\n"
                "SUBSCRIBER CTA: 'Subscribe if you survived today's challenge.'"
            ),
            "sci_fi_what_if": (
                "FORMAT: Sci-Fi 'What If?' & Cosmic Hypotheses (Category ID: '28').\n"
                "Focus on apocalyptic or crazy scientific possibilities (e.g. 'What if Earth stopped spinning for 5 seconds?' or 'What if the moon turned into gold?').\n"
                "HOOK (0-2s): Instant apocalyptic hook with intense visual urgency.\n"
                "PACING: 5 to 7 rapid visual segments (2.5-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Mind-bending cosmic realization ('Leave a like if your brain just melted').\n"
                "INFINITE LOOP ENDING: The final sentence must flow directly into the opening question hook.\n"
                "PINNED COMMENT: Provocative hypothetical question for viewers to theorize in comments.\n"
                "SUBSCRIBER CTA: 'Subscribe for daily cosmic simulations.'"
            ),
            "reddit_story_twist": (
                "FORMAT: Reddit-Style Dark Suspense & Story Plot Twists (Category ID: '24').\n"
                "Focus on gripping storytelling with an unbelievable plot twist in the last 3 seconds.\n"
                "HOOK (0-2s): Suspenseful opening line ('My grandfather left me a locked box with one rule: NEVER open it after midnight...').\n"
                "PACING: 5 to 7 rapid visual segments (2.5-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Shocking discovery ('Hit like if you would have opened that door').\n"
                "INFINITE LOOP ENDING: The twist leads directly back into the opening line.\n"
                "PINNED COMMENT: Ask viewers what they would do in this exact situation.\n"
                "SUBSCRIBER CTA: 'Subscribe for true internet plot twists.'"
            ),
            "funny_comedy": (
                "FORMAT: Viral POV Comedy & Sarcastic Twists (Category ID: '23').\n"
                "Focus on hilarious everyday situations, sarcastic life advice, or unexpected comedy punchlines.\n"
                "HOOK (0-2s): Laugh-out-loud relatable POV hook.\n"
                "PACING: 5 to 7 rapid visual segments (2.5-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Peak comedic realization ('Like this if you do this every single day').\n"
                "INFINITE LOOP ENDING: The punchline seamlessly restarts the situation at the opening hook.\n"
                "PINNED COMMENT: 'Be honest: Have you done this? Yes or No?'\n"
                "SUBSCRIBER CTA: 'Subscribe for your daily dopamine hit.'"
            ),
            "meme_reaction": (
                "FORMAT: Current Viral Meme Content & Relatable Meme Reactions (Category ID: '23').\n"
                "Focus on popular viral meme trends, internet culture humor, funny relatable POV meme situations, and comedic commentary.\n"
                "HOOK (0-2s): Instant viral meme hook (e.g. 'POV: You try to do a simple task at 2 AM and the universe chooses violence...').\n"
                "PACING: 5 to 7 rapid visual segments (2.5-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Absurd meme climax ('Drop a like if this is painfully accurate').\n"
                "INFINITE LOOP ENDING: Loops straight back into the opening POV premise.\n"
                "PINNED COMMENT: 'Tag a friend who does this every single time!'\n"
                "SUBSCRIBER CTA: 'Subscribe for daily viral memes! 🎭'"
            ),
            "geopolitical_news": (
                "FORMAT: Breaking Geopolitical News & World Power Shifts (Category ID: '25').\n"
                "Focus on intense global power moves, breaking international conflicts, military alliance shifts, trade wars, sanctions, or secret diplomatic maneuvers.\n"
                "HOOK (0-2s): High-urgency geopolitical shock hook (e.g. 'What just happened at the global summit in the last 24 hours is changing world power forever...').\n"
                "PACING: 5 to 7 rapid visual segments (2.5-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Shocking geopolitical prediction ('Drop a like if you think this will trigger a global conflict').\n"
                "INFINITE LOOP ENDING: Concluding statement connects directly into the opening breaking news hook.\n"
                "PINNED COMMENT: 'Do you agree with this move? Comment your country and thoughts below!'\n"
                "SUBSCRIBER CTA: 'Subscribe for daily breaking geopolitical intelligence. 🌍'"
            ),
            "trading_financial": (
                "FORMAT: Trending Trading News, Market Shocks & Crypto Surges (Category ID: '25').\n"
                "Focus on breaking market trends, Wall Street shocks, crypto price surges/crashes, Federal Reserve rate decisions, tech stock wars, or wealth strategies.\n"
                "HOOK (0-2s): Intense financial urgency hook (e.g. 'If you hold Crypto or Tech stocks today, this emergency market alert changes everything...').\n"
                "PACING: 5 to 7 rapid visual segments (2.5-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): High-impact price insight ('Hit like if you're holding through this crash').\n"
                "INFINITE LOOP ENDING: Final price caution flows directly back into the opening alert hook.\n"
                "PINNED COMMENT: 'What's your price target this week? Drop your coin/stock below!'\n"
                "SUBSCRIBER CTA: 'Subscribe for daily trading alerts before the market opens! 📈'"
            ),
            "meme_news": (
                "FORMAT: Latest Viral Meme News, Internet Pop Culture Drama & Sarcastic Hot Takes (Category ID: '23').\n"
                "Focus on breaking viral internet drama, trending X/TikTok memes, celebrity viral chaos, funny AI meme trends, and sarcastic comedic commentary.\n"
                "HOOK (0-2s): Scroll-stopping viral meme news hook (e.g. 'The internet is currently losing its mind over this unbelievable viral drama...').\n"
                "PACING: 5 to 7 rapid visual segments (2.5-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Hilarious internet hot take ('Like if the internet went too far with this').\n"
                "INFINITE LOOP ENDING: Last dramatic sentence connects back to the opening hook.\n"
                "PINNED COMMENT: 'Who was in the right here? Team A or Team B?'\n"
                "SUBSCRIBER CTA: 'Subscribe for daily internet drama updates! 🔥'"
            ),
            "mind_bending_facts": (
                "FORMAT: Mind-Bending Cosmic & Human Anomalies (Category ID: '27').\n"
                "Focus on unbelievable secrets about the universe, human body, or high tech that shock the brain.\n"
                "HOOK (0-2s): Mind-blowing scroll stopper (e.g. 'There is a place on Earth where gravity physically works backwards...').\n"
                "PACING: 5 to 7 rapid visual segments (2.5-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Shocking scientific fact ('Like this video if you didn't know this existed').\n"
                "INFINITE LOOP ENDING: Final fact loops seamlessly into the opening statement.\n"
                "PINNED COMMENT: 'Did you know this before watching? Tell us below!'\n"
                "SUBSCRIBER CTA: 'Subscribe for daily brain upgrades.'"
            ),
            "kids_animation_curiosity": (
                "FORMAT: Ultra-Viral Kids & Family Curiosity / Wild Animal & Science Wonders (Category ID: '27' or '24').\n"
                "Focus on captivating, wonder-filled fun facts about wild animals, giant dinosaurs, outer space mysteries, and crazy nature secrets that kids, teens, and families find addictive.\n"
                "HOOK (0-2s): High-energy, wonder-filled question (e.g. 'Did you know that an octopus actually has THREE hearts and BLUE blood?!').\n"
                "PACING: 5 to 7 bright, colorful, fast-paced visual segments (2-3.5s per cut).\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Fun, kid-friendly like prompt ('Smash that like button if you love animals! 🐾').\n"
                "INFINITE LOOP ENDING: The closing fun fact seamlessly loops right back into the opening wonder hook for endless rewatches.\n"
                "PINNED COMMENT: 'What is your all-time favorite animal? Comment 1 for Lion, 2 for Shark, or type your favorite below! 🌟'\n"
                "SUBSCRIBER CTA: 'Subscribe to explore the wildest animal wonders every single day! 🦁'"
            ),
            "kids_riddle_challenge": (
                "FORMAT: Interactive Kids & Teen Riddle / Brain Challenge (Category ID: '27').\n"
                "Focus on fun visual riddles, countdown challenges, or 'Can You Spot The Difference' brain games that compel kids and teens to watch repeatedly.\n"
                "HOOK (0-2s): High-stakes riddle challenge (e.g. 'Only 3% of kids can solve this riddle before the 5-second timer runs out! Can you?').\n"
                "PACING: 5 to 7 rapid clue segments with ticking tension.\n"
                "ENGAGEMENT / LIKE TRIGGER (70-80%): Challenge trigger ('Hit like if you figured it out before the answer!').\n"
                "INFINITE LOOP ENDING: The solution reveal leads smoothly back into the opening challenge hook.\n"
                "PINNED COMMENT: 'Did you guess it in time? Be honest and drop your answer below! 👇🧠'\n"
                "SUBSCRIBER CTA: 'Subscribe to test your brain with daily riddle challenges!'"
            )
        }.get(style, "FORMAT: Dark History & Eerie Unsolved Mysteries (Category ID: '24').")

        prompt = f"""
You are a World-Class YouTube Shorts Algorithm Growth Strategist and Viral Content Creator.
I want to make a viral 20-30 second vertical Short about the topic: "{topic}".

Viral Style & Execution Guide:
{style_instructions}

Here is our channel's performance history:
{prev_context}

Here are top viral competitor Shorts in this niche:
{comp_context}

Task:
Generate a ScriptPackage optimized for extreme watch retention (>100% via seamless looping), viral engagement spikes (likes & comments), and high subscriber conversions.

CRITICAL VIRAL ALGORITHM CONSTRAINTS:
1. TOTAL WORD COUNT & PACING: Total spoken words across ALL segments (sum of 'narration' fields) MUST strictly be between 50 and 70 words. Split into 5 to 7 snappy segments (2.5 to 3.5 seconds each) so visual cuts remain rapid and dynamic.
2. 0-2s SCROLL-STOP HOOK: Segment 1 must immediately grab attention with an irresistible hook, question, or provocative statement. No filler greetings!
3. INFINITE LOOP MECHANISM: The final sentence in the last segment MUST grammatically and logically bridge directly into the opening hook line of segment 1. This trick encourages viewers to rewatch automatically, supercharging the Average Percentage Viewed (APV > 100%).
4. ENGAGEMENT LIKE TRIGGER: Around the 70-80% mark (segment 4 or 5), integrate a punchy, emotional like trigger ("Drop a like if...", "Hit like if...").
5. HIGH-CONVERTING SUBSCRIBER CTA: Deliver an urgent, benefit-driven subscriber CTA in the closing segment.
6. PINNED COMMENT: Provide an engaging discussion, dilemma, or debate question in 'pinned_comment' designed to provoke tons of replies in the comment section.
7. CATEGORY ID: Set 'category_id' to the best matching numeric YouTube category ('23' Comedy, '24' Entertainment, '25' News/Politics, '27' Education, '28' Tech).
8. TITLE: Keep under 50 characters, high CTR, and end with '#shorts #viral'.
9. VISUALS & PEXELS: In 'pexels_query' fields, output a simple 2-3 word query for cinematic stock video matching the segment (e.g. 'dark forest mist', 'brain glowing', 'storm ocean', 'scary doorway').
10. TONE: In 'tone' fields, specify vocal delivery instructions (e.g. 'urgent serious', 'dramatic whisper', 'mysterious slow', 'confident bold').
"""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=ScriptPackage,
                temperature=0.7,
            ),
        )

        # Parse the structured JSON response
        try:
            # The SDK parses this automatically if response_schema is provided,
            # but we can also load it safely.
            data = json.loads(response.text)
            return ScriptPackage(**data)
        except Exception as e:
            # Fallback parsing/wrapping in case of edge cases
            if hasattr(response, "text"):
                raw_json = json.loads(response.text)
                return ScriptPackage(**raw_json)
            raise RuntimeError(f"Failed to generate structured script: {str(e)}")

    def suggest_viral_ideas(
        self,
        previous_shorts: List[dict],
        competitor_shorts: List[dict],
        api_key_override: Optional[str] = None
    ) -> List[dict]:
        """
        Suggests 3 viral Short concepts based on channel history and competitors.
        """
        client = self._get_client(api_key_override)
        if not client:
            raise ValueError("Gemini API key is not configured. Please add it to your settings.")

        # Prepare context summaries
        prev_context = ""
        if previous_shorts:
            prev_context = "My previous Shorts performance:\n"
            for s in previous_shorts[:10]:
                prev_context += f"- Title: '{s.get('title')}' | Views: {s.get('views', 0)} | Likes: {s.get('likes', 0)}\n"
        else:
            prev_context = "No previous Shorts data available. This is a fresh channel.\n"

        comp_context = ""
        if competitor_shorts:
            comp_context = "Top viral competitor Shorts in our niche:\n"
            for s in competitor_shorts[:10]:
                comp_context += f"- Title: '{s.get('title')}' | Views: {s.get('views', 0)} | Description: {s.get('description', '')[:100]}...\n"
        else:
            comp_context = "No competitor Shorts data provided. Focus on universal high-converting hook patterns.\n"

        prompt = f"""
You are an expert YouTube Shorts Channel Growth Consultant and viral content creator.
Analyze our channel's performance and competitor trends, and suggest exactly 3 viral Short concepts.
Rather than overused simple facts, focus on high-converting viral formats (such as Dark History Mysteries, Dark Psychology Hacks, Impossible Survival Dilemmas / Would You Rather, Sci-Fi What-If Scenarios, or Reddit-style Story Twists) that naturally force viewers to stop scrolling, watch to the end, and subscribe.

Our channel's previous performance:
{prev_context}

Top viral competitor Shorts:
{comp_context}

Task:
Suggest exactly 3 viral Short concepts across these high-converting formats. Return them structured in JSON matching the response schema.
"""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=IdeaList,
                temperature=0.8,
            ),
        )

        try:
            data = json.loads(response.text)
            return data.get("suggestions", [])
        except Exception as e:
            print(f"Error parsing viral ideas suggestions: {e}")
            if hasattr(response, "text"):
                try:
                    raw = json.loads(response.text)
                    return raw.get("suggestions", [])
                except:
                    pass
            return []

    def refine_script_for_virality(
        self,
        package: ScriptPackage,
        target_min_words: int = 48,
        target_max_words: int = 70,
        api_key_override: Optional[str] = None,
    ) -> ScriptPackage:
        """
        Quality-gate refinement pass: tightens pacing to 48-70 spoken words (20-28s),
        sharpens the 0-2s scroll-stopping hook, and ensures a seamless loop ending.
        """
        word_count = sum(len((seg.narration or "").split()) for seg in package.segments)
        if target_min_words <= word_count <= target_max_words and len(package.segments) >= 4:
            return package

        client = self._get_client(api_key_override)
        if not client:
            return package

        prompt = f"""
You are an elite YouTube Shorts Retention Editor.
This script package currently has {word_count} total spoken words across {len(package.segments)} segments.
Rewrite the segments so the total spoken word count across ALL `narration` fields is STRICTLY between {target_min_words} and {target_max_words} words (5 to 7 rapid segments, ~20-28 seconds total).

Requirements:
1. Segment 1 must be an instant 0-2s scroll-stopping hook with zero filler greetings.
2. Keep the exact core topic, title, and style intent.
3. The final sentence of the last segment must loop seamlessly back into Segment 1.
4. Keep `pexels_query` concise (2-3 cinematic visual keywords per segment).

Current ScriptPackage JSON:
{package.model_dump_json()}
"""
        try:
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=ScriptPackage,
                    temperature=0.6,
                ),
            )
            data = json.loads(response.text)
            return ScriptPackage(**data)
        except Exception as e:
            print(f"Script refinement skipped due to error: {e}")
            return package

    def generate_youtube_metadata(
        self,
        title: str,
        description: str,
        api_key_override: Optional[str] = None
    ) -> VideoMetadataResponse:
        """
        Uses Gemini to suggest YouTube tags and the best Category ID based on title and description.
        """
        client = self._get_client(api_key_override)
        if not client:
            # Fallback defaults if key is not configured
            return VideoMetadataResponse(tags=["shorts", "video"], category_id="22")

        prompt = f"""
You are an expert YouTube SEO optimizer assistant.
Based on the following video Title and Description, generate:
1. 'tags': A list of 10 to 15 optimized, search-friendly tags (keywords).
2. 'category_id': The best-fitting numeric YouTube category ID. Choose from:
   - '28' (Science & Technology)
   - '27' (Education)
   - '24' (Entertainment)
   - '20' (Gaming)
   - '22' (People & Blogs)
   - '17' (Sports)
   - '10' (Music)
   - '1' (Film & Animation)
   - '2' (Autos & Vehicles)
   - '15' (Pets & Animals)

Video Title: "{title}"
Video Description: "{description}"

Task:
Generate the VideoMetadataResponse JSON. Make tags highly relevant to search traffic.
"""
        try:
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=VideoMetadataResponse,
                    temperature=0.7,
                ),
            )
            data = json.loads(response.text)
            return VideoMetadataResponse(**data)
        except Exception as e:
            print(f"Error generating YouTube metadata via Gemini: {e}")
            return VideoMetadataResponse(tags=["shorts", "video"], category_id="24")

    def generate_trending_keywords(
        self,
        api_key_override: Optional[str] = None,
        previous_shorts: Optional[List[dict]] = None,
    ) -> List[str]:
        """
        Uses Gemini AI to dynamically generate 6 high-converting, trending search keywords
        informed by the channel's own top-performing Shorts and current viral niches.
        """
        import random

        client = self._get_client(api_key_override)
        fallback = [
            "trending trading market shock",
            "crypto trading price surge alert",
            "viral meme news internet drama",
            "current viral meme reaction",
            "relatable meme comedy moments",
            "latest geopolitical news breaking",
            "world power shift geopolitical tension",
            "dark history secrets",
            "dark psychology tricks",
            "unsolved mysteries chilling",
            "impossible survival choices",
            "mind bending what if scenarios",
            "viral funny pov meme trend",
        ]
        random.shuffle(fallback)
        if not client:
            return fallback

        channel_context = ""
        if previous_shorts:
            ranked = sorted(
                previous_shorts,
                key=lambda s: (s.get("views", 0) * (1 + ((s.get("likes", 0) + s.get("comments", 0)) / max(s.get("views", 1), 1)))),
                reverse=True,
            )[:5]
            lines = [
                f"- '{s.get('title', '')}' ({s.get('views', 0)} views, {s.get('likes', 0)} likes)"
                for s in ranked
            ]
            channel_context = (
                "\nOur channel's current top-performing Shorts (lean 2-3 keywords toward what already converts for our audience):\n"
                + "\n".join(lines)
                + "\n"
            )

        prompt = f"""
You are an expert YouTube Shorts Algorithm Growth Strategist, Geopolitical Analyst, Financial Trader, & Internet Meme Expert.
Generate 6 high-converting, viral search keywords/topics for YouTube Shorts right now.
{channel_context}
CRITICAL INSTRUCTIONS:
- Do NOT focus on just one single topic or just dry static facts!
- Provide a DIVERSE, BALANCED MIX of viral search topics across ALL of the following niches:
  1. Trending Trading & Market News (crypto price moves, stock market shocks, Federal Reserve alerts).
  2. Viral Meme News & Internet Culture Drama (trending TikTok/X viral memes, funny reactions).
  3. Latest Geopolitical News & World Events (international power moves, trade wars, diplomatic shifts).
  4. Dark Psychology & Mind Games (subconscious tricks, human behavior secrets).
  5. Mind-Bending Science & Hypothetical Scenarios.
  6. Viral Kids & Family Curiosity (crazy wild animal secrets, giant dinosaurs, outer space mysteries, fun riddles for kids & teens that drive massive reach and repeat views).

Return the structured response matching the TrendingKeywordsResponse schema.
"""
        try:
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=TrendingKeywordsResponse,
                    temperature=0.8,
                ),
            )
            data = json.loads(response.text)
            kw_list = data.get("keywords", [])
            if kw_list:
                return kw_list
        except Exception as e:
            print(f"Error generating trending keywords via Gemini: {e}")

        return fallback

    def generate_comment_reply(
        self,
        comment_text: str,
        video_title: str,
        tone: str = "Enthusiastic & Friendly",
        cta_text: Optional[str] = None,
        api_key_override: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generates a personalized, engaging YouTube comment reply using Gemini 2.5 Flash.
        """
        client = self._get_client(api_key_override)
        
        # Smart fallback if AI client unavailable
        fallback_reply = f"Thanks for watching! Glad you enjoyed the Short! 🙌"
        if "part 2" in comment_text.lower():
            fallback_reply = "Part 2 is coming super soon! Make sure to subscribe so you don't miss it! 🚀"
        elif "how to" in comment_text.lower() or "make" in comment_text.lower():
            fallback_reply = "We create these Shorts using AI tools! Stay tuned for full creator tutorials! 🎬✨"
        
        if cta_text and cta_text.strip():
            fallback_reply = f"{fallback_reply} {cta_text.strip()}"

        if not client:
            return {"reply_text": fallback_reply, "sentiment": "Positive"}

        prompt = f"""
You are an engaging, popular YouTube Shorts creator responding to a fan's comment on your video.

Video Title: "{video_title}"
User Comment: "{comment_text}"
Desired Tone: "{tone}"

Requirements:
1. Write a punchy, warm, and natural reply in under 200 characters.
2. Match the specified tone ("{tone}").
3. Include 1-2 relevant emojis to boost community engagement.
4. Keep it friendly and scroll-stopping.
{"5. Attach this subtle call-to-action naturally at the end: '" + cta_text.strip() + "'" if cta_text and cta_text.strip() else ""}

Return the response matching the CommentReplyResponse schema.
"""
        try:
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=CommentReplyResponse,
                    temperature=0.7,
                ),
            )
            data = json.loads(response.text)
            reply = data.get("reply_text", "").strip()
            if reply:
                return {
                    "reply_text": reply,
                    "sentiment": data.get("sentiment", "Positive")
                }
        except Exception as e:
            print(f"Error generating comment reply via Gemini: {e}")

        return {"reply_text": fallback_reply, "sentiment": "Positive"}





