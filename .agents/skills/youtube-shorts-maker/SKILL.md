---
name: youtube-shorts-maker
description: Extracts YouTube transcripts and metadata, scores and identifies viral moments using timestamps, downloads long videos, crops center 9:16 vertical Shorts (1080x1920), and generates compelling titles, descriptions, and hashtags.
---

# YouTube Shorts Maker Skill

This skill enables the AI agent to turn long YouTube videos into engaging 9:16 vertical YouTube Shorts (1080x1920) with automated moment scoring, center cropping, and title/description generation.

## 🧰 Available CLI Scripts

All scripts are powered by Bun and located in `src/`:

| Script | Command | Purpose |
| :--- | :--- | :--- |
| **Metadata** | `bun run src/metadata.ts <url> [--save]` | Retrieves video title, channel, duration, description, views, tags. |
| **Transcript** | `bun run src/transcript.ts <url> [--lang id,en] [--save] [--text]` | Fetches subtitle cues with exact start/end timestamps and text. |
| **Download** | `bun run src/download.ts <url> [--skip-existing]` | Downloads source MP4 to `output/<videoId>/full_video.mp4`. |
| **Clip & Crop** | `bun run src/clip.ts --input <path> --start <time> --end <time> --output <path> [--focus left\|center\|right\|25%] [meta options]` | Crops video to 9:16 (1080x1920) with customizable focus offset and cuts exact segment. |
| **Telegram** | `bun run src/telegram.ts <url-or-id> [--clip <path>]` | Sends generated Shorts and summaries to Telegram bot/channel. |
| **Save Summary**| `bun run src/save-summary.ts <summary.json>` | Saves structured `shorts-summary.json` and human-readable `summary.md`. |

---

## 📊 Viral Moment Scoring Rubric (1 - 100)

When analyzing the transcript timestamps, evaluate segments according to these 4 criteria:

1. **Hook Strength (30 points)**:
   - Does the first 3-5 seconds immediately grab attention with a bold statement, question, or surprising fact?
2. **Standalone Value (30 points)**:
   - Does the clip deliver a complete thought, punchline, or insight without requiring context from the full video?
3. **Emotional / Insight Impact (25 points)**:
   - High value: mind-blowing insight, actionable tip, shocking fact, funny moment, intense debate.
4. **Pacing & Duration (15 points)**:
   - Ideal duration: **25 to 55 seconds** (maximum 60s for YouTube Shorts).
   - Starts and ends at natural sentence pauses (never cuts off mid-word or mid-thought).

---

## 🚀 Standard Agent Execution Pipeline

When the user asks to create shorts from a YouTube URL:

### Step 1: Fetch Video Metadata & Transcript
Run the metadata and transcript scripts to analyze the video content:
```bash
bun run src/metadata.ts "<YOUTUBE_URL>" --save
bun run src/transcript.ts "<YOUTUBE_URL>" --save --text
```

### Step 2: Analyze & Score Viral Moments
1. Read the timestamped transcript.
2. Select the top N best moments (default: 3 to 5 moments unless user specifies).
3. For each moment, determine:
   - `startTime` and `endTime` (exact seconds or MM:SS format)
   - `duration` (25s - 55s recommended)
   - `score` (1-100 based on scoring rubric)
   - `title`: Catchy, high-CTR Short title (with relevant emojis, under 60 chars)
   - `description`: 2-3 sentence engaging description + CTA + 4-6 trending hashtags (e.g., `#Shorts #Viral #YouTubeShorts`)
   - `hookReasoning`: Explanation of why this moment was selected

### Step 3: Download Full Video
Download the source video once:
```bash
bun run src/download.ts "<YOUTUBE_URL>" --skip-existing
```

### Step 4: Cut and Crop 9:16 Clips
For each selected clip, run `src/clip.ts` (specify `--focus` if the speaker is positioned off-center):
```bash
bun run src/clip.ts \
  --input "output/<VIDEO_ID>/full_video.mp4" \
  --start "<START_TIME>" \
  --end "<END_TIME>" \
  --output "output/<VIDEO_ID>/clip-<N>.mp4" \
  --focus "center" \ # options: center, left, right, far-left, far-right, or "25%", "70%"
  --title "<CATCHY_TITLE>" \
  --desc "<DESCRIPTION>" \
  --score <SCORE> \
  --reasoning "<REASONING>" \
  --excerpt "<EXCERPT>"
```

### Step 5: Save Summary & Present to User
Save the structured `shorts-summary.json` and `summary.md` in `output/<VIDEO_ID>/`, then display a clean markdown table/list showing:
- 📱 Generated Clip numbers and file paths
- ⭐ Scores and duration
- 🎯 Suggested titles, descriptions, and hashtags
- 💡 Hook reasoning

### Step 6: Send to Telegram (Optional / When Requested)
If the user requests sending the generated shorts to Telegram:
```bash
bun run src/telegram.ts "<VIDEO_ID>"
```
Or send an individual clip:
```bash
bun run src/telegram.ts --clip "output/<VIDEO_ID>/clip-1.mp4"
```
