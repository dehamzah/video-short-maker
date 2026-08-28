# 🎥 YouTube Shorts Maker (Bun & TypeScript)

Modular CLI scripts and Agent Skill to transform long YouTube videos into viral 9:16 YouTube Shorts (1080x1920) with automated moment scoring, center-crop, and title/description generation.

## 🚀 Requirements

- [Bun](https://bun.sh) (v1.0+)
- `yt-dlp` (`brew install yt-dlp`)
- `ffmpeg` (`brew install ffmpeg`)

## 📁 Project Structure

```text
├── .gemini/
│   └── skills/
│       └── youtube-shorts-maker/
│           └── SKILL.md             # Agent Skill definition & scoring rubric
├── src/
│   ├── types.ts                     # TypeScript data interfaces
│   ├── utils.ts                     # Video ID parsing, time utils, Bun.spawn runner
│   ├── metadata.ts                  # Fetches title, channel, duration, views, tags
│   ├── transcript.ts                # Extracts timestamped transcript (json3/vtt)
│   ├── download.ts                  # Downloads full video in MP4 via yt-dlp
│   ├── clip.ts                      # Crops center 9:16 (1080x1920) & clips segment
│   ├── telegram.ts                  # Sends generated Shorts & summaries to Telegram Bot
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
├── .env.example
├── package.json
└── tsconfig.json
```

## 🛠️ CLI Usage

### 1. Extract Video Metadata
```bash
bun run src/metadata.ts "https://www.youtube.com/watch?v=VIDEO_ID" --save --summary
```

### 2. Extract Timed Transcript
```bash
bun run src/transcript.ts "https://www.youtube.com/watch?v=VIDEO_ID" --save --text
```

### 3. Download Full Video
```bash
bun run src/download.ts "https://www.youtube.com/watch?v=VIDEO_ID" --skip-existing
```

### 4. Cut and Crop 9:16 Clip (with Framing/Focus)
```bash
bun run src/clip.ts \
  --input output/VIDEO_ID/full_video.mp4 \
  --start 00:45 \
  --end 01:25 \
  --output output/VIDEO_ID/clip-1.mp4 \
  --focus left \
  --title "Mind Blowing Fact! 🤯" \
  --desc "You won't believe what happens next." \
  --score 94
```
*Framing options (`--focus` / `-f`): `center` (default), `left` (or `left-third`), `right` (or `right-third`), `far-left`, `far-right`, or custom percentages (`25%`, `70%`, `0.3`).*

### 5. Send Shorts to Telegram Bot
Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` in your `.env` file (see `.env.example`), then:
```bash
# Send all clips generated for a video
bun run telegram "https://www.youtube.com/watch?v=VIDEO_ID"

# Send a single clip file
bun run telegram --clip output/VIDEO_ID/clip-1.mp4
```

## 🤖 Using as an Agent Skill

This repository includes a ready-to-use Agent Skill at [`.gemini/skills/youtube-shorts-maker/SKILL.md`](file:///Users/hamzah/code/short-videos/.gemini/skills/youtube-shorts-maker/SKILL.md).

When you ask the AI Agent:
> *"Buatkan 3 short video dari YouTube: https://www.youtube.com/watch?v=..."*

The agent will automatically:
1. Fetch metadata & timestamped transcript.
2. Score viral moments based on hook strength, standalone value, and pacing.
3. Download the source video.
4. Render 9:16 center-cropped clips (1080x1920).
5. Generate optimized titles, descriptions, hashtags, and a structured summary report.
