# 🎥 Video Short Maker (Bun & TypeScript)

Modular CLI scripts and an AI Agent Skill to turn long-form videos into ready-to-post **9:16 vertical short videos (1080x1920, under 3 minutes)** for **YouTube Shorts**, **TikTok**, and **Instagram Reels**—with automated moment scoring, configurable horizontal framing, and platform-tailored copywriting.

## ✨ Highlights

- **Multi-Platform Ready**: Tailored titles, captions, CTAs, and hashtags for **YouTube Shorts**, **TikTok**, and **Instagram Reels**.
- **Flexible Duration (< 3 Minutes)**: No artificial 60-second cap—supports segments up to **175s (strictly < 180s)** so complete stories, explanations, and punchlines land cleanly across all three platforms.
- **Smart Framing (`--focus`)**: Center, left/right thirds, far-left/right, or exact percentage horizontal crop offsets (`25%`, `70%`, etc.).
- **Local & YouTube Support**: Full pipeline for YouTube URLs, plus direct 9:16 clipping on local video files via `src/clip.ts`.

---

## 🚀 Prerequisites

Install the required CLI tools before using the scripts or Agent Skill:

- [Bun](https://bun.sh) (v1.0+)
- `yt-dlp` (`brew install yt-dlp`)
- `ffmpeg` (`brew install ffmpeg`)

Clone the repository and install dev types (optional):

```bash
git clone https://github.com/dehamzah/video-short-maker.git
cd video-short-maker
bun install
```

---

## 🤖 Installing the Skill for AI Agents

This repository provides the **`video-short-maker`** Agent Skill at [`.agents/skills/video-short-maker/SKILL.md`](./.agents/skills/video-short-maker/SKILL.md).

> **Note:** Because the skill executes the Bun CLI scripts in `src/` (`src/metadata.ts`, `src/transcript.ts`, `src/download.ts`, `src/clip.ts`, `src/save-summary.ts`), run your AI agent inside a cloned `video-short-maker` workspace so those scripts are available.

### Option 1: Open the Repo Directly (Recommended)

Most modern AI coding agents automatically discover skills in `.agents/skills/*/SKILL.md` when you open this repository as your workspace (including **Antigravity**, **Codex**, **Cursor**, **OpenCode**, and other Agent Skills–compatible tools):

```bash
git clone https://github.com/dehamzah/video-short-maker.git
cd video-short-maker
```

Open the folder in your AI agent—no extra installation step is needed.

### Option 2: Install via Skills CLI (`npx skills`)

Use the open [Skills CLI](https://skills.sh/) to install the skill into your agent's skill directory (works across Claude Code, Cursor, Codex, Antigravity, Windsurf, and more):

```bash
# Install into the current project
npx skills add dehamzah/video-short-maker@video-short-maker

# Or install globally (user-level)
npx skills add dehamzah/video-short-maker@video-short-maker -g
```

To check for or pull updates later:

```bash
npx skills check
npx skills update
```

### Option 3: Manual Installation (Copy / Symlink)

If your AI agent looks in a tool-specific skills directory, symlink or copy `.agents/skills/video-short-maker` into that directory:

| AI Agent | Project-Level Path | Global (User-Level) Path |
| :--- | :--- | :--- |
| **Antigravity** | `.agents/skills/video-short-maker` *(auto-discovered)* | `~/.gemini/config/skills/video-short-maker` |
| **Claude Code** | `.claude/skills/video-short-maker` | `~/.claude/skills/video-short-maker` |
| **Codex** | `.agents/skills/video-short-maker` *(auto-discovered)* | `~/.codex/skills/video-short-maker` |
| **Cursor** | `.cursor/skills/video-short-maker` *(or `.agents/skills/`)* | `~/.cursor/skills/video-short-maker` |

Example using a symlink inside the cloned repository (e.g., for Claude Code):

```bash
mkdir -p .claude/skills
ln -s ../../.agents/skills/video-short-maker .claude/skills/video-short-maker
```

Example installing globally for Antigravity:

```bash
mkdir -p ~/.gemini/config/skills
ln -s "$(pwd)/.agents/skills/video-short-maker" ~/.gemini/config/skills/video-short-maker
```

### 💬 Example Prompts

Once installed, ask your AI agent naturally:

- *"Buatkan 3 short video untuk TikTok dan Instagram Reels dari YouTube: https://www.youtube.com/watch?v=..."*
- *"Create 5 vertical clips (under 3 minutes each) for YouTube Shorts from https://youtu.be/... focusing on the best storytelling moments."*
- *"Potong video lokal `output/sample.mp4` dari 01:10 sampai 02:45 dengan fokus ke pembicara sebelah kiri untuk IG Reels."*

The agent will automatically:
1. Fetch video metadata & timestamped transcript.
2. Score high-retention moments prioritizing complete message delivery and clean cut boundaries (< 3 minutes).
3. Download the source video (`1080p` by default).
4. Inspect framing when needed and render 9:16 cropped clips (`1080x1920`).
5. Generate platform-tailored titles, captions, hashtags, and save `shorts-summary.json` + `summary.md`.

---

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

---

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
