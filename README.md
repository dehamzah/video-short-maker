# 🎥 Video Short Maker (Bun & TypeScript)

Modular CLI scripts and Agent Skill to transform long-form videos into ready-to-post 9:16 vertical short videos (1080x1920, under 3 minutes) for **YouTube Shorts**, **TikTok**, and **Instagram Reels**—with automated moment scoring, configurable horizontal framing, and platform-tailored copywriting.

## 🚀 Requirements

- [Bun](https://bun.sh) (v1.0+)
- `yt-dlp` (`brew install yt-dlp`)
- `ffmpeg` (`brew install ffmpeg`)

## 📁 Project Structure

```text
├── .agents/
│   └── skills/
│       └── video-short-maker/
│           └── SKILL.md             # Agent Skill definition, platform guide & scoring rubric
├── src/
│   ├── types.ts                     # TypeScript data interfaces
│   ├── utils.ts                     # Video ID parsing, time utils, Bun.spawn runner
│   ├── metadata.ts                  # Fetches title, channel, duration, views, tags
│   ├── transcript.ts                # Extracts timestamped transcript (json3/vtt)
│   ├── download.ts                  # Downloads full video in MP4 via yt-dlp
│   ├── clip.ts                      # Crops 9:16 (1080x1920) with focus & cuts segment
│   └── save-summary.ts              # Saves shorts-summary.json & summary.md
├── output/                          # Generated outputs per video ID
│   └── <videoId>/
│       ├── full_video.mp4
│       ├── metadata.json
│       ├── transcript.json
│       ├── transcript.txt
│       ├── clip-1.mp4
│       ├── clip-1.json
│       ├── shorts-summary.json
│       └── summary.md
├── package.json
└── tsconfig.json
```

## 🛠️ CLI Usage

### 1. Extract Video Metadata
```bash
bun run metadata "https://www.youtube.com/watch?v=VIDEO_ID" --save --summary
```

### 2. Extract Timed Transcript
```bash
bun run transcript "https://www.youtube.com/watch?v=VIDEO_ID" --save --text
```

### 3. Download Full Video
```bash
bun run download "https://www.youtube.com/watch?v=VIDEO_ID" --quality 1080p --skip-existing
```

### 4. Cut and Crop 9:16 Clip (with Framing/Focus & Metadata)
```bash
bun run clip -- \
  --input output/VIDEO_ID/full_video.mp4 \
  --start 00:45 \
  --end 02:15 \
  --output output/VIDEO_ID/clip-1.mp4 \
  --focus left \
  --clip-number 1 \
  --title "Mind Blowing Fact! 🤯" \
  --desc "You won't believe what happens next." \
  --hashtags "#Insights,#Storytelling,#Reels" \
  --platforms "YouTube Shorts,TikTok,Instagram Reels" \
  --score 94
```
- **Framing options (`--focus` / `-f`)**: `center` (default), `left` (`left-third`), `right` (`right-third`), `far-left`, `far-right`, or custom percentages (`25%`, `70%`, `0.3`).
- **Encoding quality (`--crf`)**: `0`–`51` (default `20`; higher = smaller file size).

### 5. Save Structured Summary Report
```bash
bun run summary output/VIDEO_ID/shorts-summary.json
```

## 🤖 Using as an Agent Skill

This repository includes a ready-to-use Agent Skill at [`.agents/skills/video-short-maker/SKILL.md`](file:///Users/hamzah/code/short-videos/.agents/skills/video-short-maker/SKILL.md) supporting **YouTube Shorts**, **TikTok**, and **Instagram Reels** with flexible durations **under 3 minutes**.

When you ask the AI Agent:
> *"Buatkan 3 short video untuk TikTok dan Reels dari YouTube: https://www.youtube.com/watch?v=..."*

The agent will automatically:
1. Fetch metadata & timestamped transcript.
2. Score high-retention moments prioritizing complete message delivery and clean cut points (< 3 minutes).
3. Download the source video.
4. Check framing and render 9:16 cropped clips (1080x1920).
5. Generate platform-tailored titles, captions, hashtags, and a structured summary report.
