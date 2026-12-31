---
name: video-short-maker
description: >-
  Creates 9:16 vertical short-form videos (1080x1920, under 3 minutes) for
  YouTube Shorts, TikTok, and Instagram Reels from long YouTube videos or local
  video files. Use this skill when the user wants to extract YouTube metadata
  and transcripts, identify and score high-retention moments, clip and crop
  vertical videos with customizable framing, and generate platform-optimized
  titles, captions, hashtags, and summary reports.
---

# Video Short Maker Skill

This skill turns long-form videos into ready-to-post 9:16 vertical short videos (1080x1920) for **YouTube Shorts**, **TikTok**, and **Instagram Reels**—with flexible durations up to **under 3 minutes**, message-first cut boundaries, smart horizontal framing, and platform-tailored copywriting.

---

## 🎯 Target Platforms & Duration Rules

### Flexible Duration (Strictly < 3 Minutes)
- **No artificial 60-second cap.** A clip can be anywhere from **~20 seconds up to 2 minutes 55 seconds (max 175s, strictly < 180s)** so a single export stays compatible with **YouTube Shorts (3 min)**, **Instagram Reels (3 min)**, and **TikTok (up to 10 min)**.
- **Message completeness beats brevity.** Never rush a cut or chop off an explanation, story, or punchline just to force it under 60 seconds—and never pad a crisp 35-second insight just to make it longer.
- Use duration tiers as loose pacing guides, not hard limits:
  - **20–60s**: Punchy hook, single sharp tip, hot take, or quick Q&A.
  - **60–120s**: Full explanation, analogy, structured tip list, or mini-debate.
  - **120–175s**: Complete story arc, deep breakdown, or multi-step insight that genuinely needs the runtime to land cleanly.

### Platform Packaging Guide
Match the title, caption/description, CTA, and hashtags to the user's target platform(s). If the user does not specify a platform, produce **multi-platform ready copy** (universal niche hashtags without forcing platform-exclusive tags like `#YouTubeShorts` or `#FYP` unless appropriate), or offer concise per-platform variants when requested.

| Platform | Max Duration | Title / Opening Line | Caption & CTA Style | Hashtags (3–5 targeted) |
| :--- | :--- | :--- | :--- | :--- |
| **YouTube Shorts** | < 180s (3 min) | Searchable, high-CTR title (< 60–70 chars) with clear curiosity gap or takeaway | 1–3 concise sentences reinforcing the topic + subscribe/comment CTA | `#Shorts` + 3–4 niche topic tags (avoid spammy generic dumps) |
| **TikTok** | < 180s (ideal for cross-post; platform allows up to 10 min) | Strong conversational hook / on-screen hook suggestion in first line | Natural, discussion-driving caption with relevant search keywords + opinion/debate CTA ("Setuju nggak? Tulis di komentar 👇") | 3–5 niche & discovery tags (e.g., topic + community tags; don't rely solely on `#FYP`) |
| **Instagram Reels** | < 180s (3 min) | Scroll-stopping hook within the **first ~125 characters** (visible before "...more") | Value-summary or micro-story caption + **Save & Share CTA** ("Save biar nggak lupa / Share ke teman atau keluarga...") | 3–5 focused niche hashtags (avoid `#Shorts` or `#TikTok`) |

> **9:16 Safe Zones Note:** On all three platforms, the bottom ~20% (captions/username) and right-hand ~15% (like/comment/share buttons) are covered by UI overlays. Keep the speaker/subject cleanly framed away from those edges when choosing `--focus`.

---

## 🧰 Available CLI Scripts

All scripts are powered by Bun and located in `src/`:

| Script | Command | Purpose |
| :--- | :--- | :--- |
| **Metadata** | `bun run src/metadata.ts <url> [--save] [--summary]` | Retrieves video title, channel, duration, description, views, tags. |
| **Transcript** | `bun run src/transcript.ts <url> [--lang id,en] [--save] [--text]` | Fetches subtitle cues with exact start/end timestamps and text. |
| **Download** | `bun run src/download.ts <url> [--quality 1080p\|best\|720p\|480p] [--skip-existing]` | Downloads source MP4 to `output/<videoId>/full_video.mp4`. |
| **Clip & Crop** | `bun run src/clip.ts --input <path> --start <time> --end <time> --output <path> [--focus <pos>] [--crf <n>] [meta options]` | Crops any video (YouTube download or local file) to 9:16 (1080x1920) with configurable horizontal focus, encoding quality, and companion JSON metadata. |
| **Save Summary** | `bun run src/save-summary.ts <summary.json>` | Writes `output/<videoId>/shorts-summary.json` and generates human-readable `summary.md`. |

> **Local Video Files:** `metadata.ts`, `transcript.ts`, and `download.ts` only accept YouTube URLs/IDs. If the user provides a local `.mp4` file (with timestamps or a transcript), skip Steps 1 & 3 and use `src/clip.ts` directly.

---

## 📊 Moment Scoring Rubric (1 - 100)

Evaluate candidate segments from the transcript using these 4 criteria:

1. **Hook Strength (30 points)**:
   - Do the first 3–5 seconds immediately arrest attention with a sharp question, bold claim, relatable dilemma, or curiosity gap?
   - Does it open cleanly without vague back-references (e.g., *"nah seperti yang tadi saya bilang..."*)?
2. **Standalone Completeness (30 points)**:
   - Does the clip convey a complete thought, argument, story, or answer from setup to resolution without requiring viewers to watch the full source video?
3. **Emotional / Insight Impact (25 points)**:
   - High-value moments: counter-intuitive insight, actionable advice, memorable analogy, relatable conflict, humor, or strong emotional resonance that drives saves, shares, and comments.
4. **Pacing, Cut Precision & Narrative Arc (15 points)**:
   - Duration naturally fits the message and stays **strictly under 180 seconds** (recommended max **175s**).
   - Zero unnecessary rambling at the start/end, and zero rushed cutoffs.
   - Starts and ends on natural sentence boundaries and vocal pauses—never mid-word, mid-clause, or mid-thought.

---

## 🚀 Standard Agent Execution Pipeline

### Step 1: Fetch Video Metadata & Transcript
Run metadata with `--summary` (keeps terminal output concise) and save the transcript:
```bash
bun run src/metadata.ts "<YOUTUBE_URL>" --save --summary
bun run src/transcript.ts "<YOUTUBE_URL>" --save
```
- For short videos, you may pass `--text` to inspect the transcript immediately.
- For long videos (30+ minutes), omit `--text` and read `output/<VIDEO_ID>/transcript.txt` cleanly with file reading tools to avoid flooding stdout.
- Default subtitle language priority is `id,id-orig,en,en-orig`. Pass `--lang <codes>` if the video is in another language.
- If YouTube has no subtitles/captions available, inform the user clearly (or ask if they want to provide timestamps/transcript manually).

### Step 2: Analyze Transcript & Select Moments (< 3 Minutes)
1. Read `output/<VIDEO_ID>/transcript.txt` thoroughly (in chunks if long so great moments late in the video aren't missed).
2. Select the top **N** moments (default: **3 to 5** unless the user specifies otherwise).
3. Refine exact cut boundaries carefully:
   - Never cut off the setup or conclusion just to squeeze under 60s—extend up to **175s (< 3 min)** whenever the message needs it.
   - Auto-generated YouTube captions (`isAutoGenerated: true`) often drift by 0.3–1.0s. Add slight breathing room (~0.3–0.5s before the opening word and ~0.5–1.0s after the closing word) so audio does not clip mid-syllable.
4. For each selected moment, prepare:
   - `startTime` and `endTime` (numeric seconds for JSON, e.g., `125.5`; `MM:SS` or seconds for `src/clip.ts`)
   - `duration` (`endTime - startTime`, strictly `< 180`)
   - `score` (1–100 using the rubric above)
   - `targetPlatforms`: e.g. `["YouTube Shorts", "TikTok", "Instagram Reels"]` or user-requested platform(s)
   - `title`: Hook-first title tailored to target platform(s)
   - `description`: Platform-appropriate caption + CTA (matching the video's language unless user requests otherwise)
   - `hashtags`: Array of 3–5 targeted hashtags tailored to target platform(s)
   - `hookReasoning`: Why this moment works and why the chosen duration/cut fits
   - `transcriptExcerpt`: Key verbatim lines from the segment

### Step 3: Download Source Video
Download once using `--quality 1080p` by default (avoids downloading unnecessarily huge 4K streams when final output is 1080x1920; use `--quality best` only if needed):
```bash
bun run src/download.ts "<YOUTUBE_URL>" --quality 1080p --skip-existing
```

### Step 4: Verify Framing (`--focus`) & Render 9:16 Clips
Before rendering, check whether the speaker is centered or off-center (especially for podcasts, 2-person interviews, or slides-plus-speaker layouts):
- **Optional quick visual check:** Extract a reference frame from `full_video.mp4` at a clip's midpoint and inspect it:
  ```bash
  ffmpeg -y -ss <MIDPOINT_SECONDS> -i "output/<VIDEO_ID>/full_video.mp4" -frames:v 1 "output/<VIDEO_ID>/preview-frame.jpg"
  ```
  Choose `--focus` from: `center` (default), `left` (`25%`), `right` (`75%`), `far-left` (`0%`), `far-right` (`100%`), or any custom percentage like `"35%"` or `"65%"`. (Remove temporary preview frames after checking to keep output tidy.)

Render each clip with `src/clip.ts`:
```bash
bun run src/clip.ts \
  --input "output/<VIDEO_ID>/full_video.mp4" \
  --start "<START_TIME>" \
  --end "<END_TIME>" \
  --output "output/<VIDEO_ID>/clip-<N>.mp4" \
  --focus "center" \
  --clip-number <N> \
  --title "<TITLE>" \
  --desc "<DESCRIPTION>" \
  --hashtags "#Tag1,#Tag2,#Tag3" \
  --platforms "YouTube Shorts,TikTok,Instagram Reels" \
  --score <SCORE> \
  --reasoning "<HOOK_REASONING>" \
  --excerpt "<TRANSCRIPT_EXCERPT>"
```
- Optional `--crf <0-51>` (default `20`): increase slightly (e.g., `23`–`25`) if smaller file sizes are desired for longer 2–3 minute clips.

### Step 5: Save Structured Summary & Validate Outputs
Write a JSON payload conforming to the `ShortsSummary` schema (note: `startTime`, `endTime`, and `duration` **must be numbers in seconds**, not `"MM:SS"` strings, or `save-summary.ts` will format timestamps as `NaN:NaN`):

```json
{
  "videoId": "<VIDEO_ID>",
  "sourceTitle": "<SOURCE_TITLE>",
  "sourceUrl": "https://www.youtube.com/watch?v=<VIDEO_ID>",
  "generatedAt": "<ISO_8601_TIMESTAMP>",
  "targetPlatforms": ["YouTube Shorts", "TikTok", "Instagram Reels"],
  "clips": [
    {
      "clipNumber": 1,
      "title": "<TITLE>",
      "description": "<CAPTION_WITH_CTA>",
      "hashtags": ["#Tag1", "#Tag2", "#Tag3"],
      "targetPlatforms": ["YouTube Shorts", "TikTok", "Instagram Reels"],
      "startTime": 125.5,
      "endTime": 218.0,
      "duration": 92.5,
      "score": 94,
      "hookReasoning": "<WHY_THIS_CLIP_WORKS>",
      "transcriptExcerpt": "<KEY_EXCERPT>",
      "focus": "center",
      "outputVideoFile": "output/<VIDEO_ID>/clip-1.mp4",
      "outputMetaFile": "output/<VIDEO_ID>/clip-1.json"
    }
  ]
}
```

Save via `src/save-summary.ts`:
```bash
bun run src/save-summary.ts "output/<VIDEO_ID>/shorts-summary.json"
```

#### Verification Checklist Before Presenting Results
1. Confirm every `output/<VIDEO_ID>/clip-<N>.mp4` exists and is non-empty.
2. Confirm every clip duration is strictly `< 180s` (and matches intended clean boundaries).
3. Confirm `output/<VIDEO_ID>/shorts-summary.json` and `output/<VIDEO_ID>/summary.md` exist and contain valid timestamps (no `NaN`).
4. Present a clean summary to the user showing:
   - Target platform(s) optimized for
   - Clip numbers, file paths (clickable links), timestamps, duration, framing focus, and score
   - Suggested titles, captions/descriptions, and hashtags
   - Hook & cut reasoning
