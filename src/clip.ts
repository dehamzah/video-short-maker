#!/usr/bin/env bun
import { runCommand, timestampToSeconds } from "./utils.ts";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { ShortClipProposal } from "./types.ts";

export interface ClipOptions {
  input: string;
  output: string;
  start: string | number;
  end?: string | number;
  duration?: string | number;
  focus?: string; // "center" | "left" | "right" | "far-left" | "far-right" | percentage (e.g. "25%", "0.3")
  crf?: number; // x264 CRF quality (0-51, default: 20)
  // Metadata fields for optional companion JSON
  clipNumber?: number;
  title?: string;
  description?: string;
  hashtags?: string[];
  targetPlatforms?: string[];
  score?: number;
  reasoning?: string;
  transcriptExcerpt?: string;
}

export function parseHashtags(raw?: string): string[] | undefined {
  if (!raw) return undefined;
  const tokens = raw
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.startsWith("#") ? t : `#${t}`));
  const unique = Array.from(new Set(tokens));
  return unique.length > 0 ? unique : undefined;
}

export function parseCsvList(raw?: string): string[] | undefined {
  if (!raw) return undefined;
  const items = raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const unique = Array.from(new Set(items));
  return unique.length > 0 ? unique : undefined;
}

export function getFocusXExpression(focus?: string): string {
  if (!focus) return "(iw-ow)/2";

  const normalized = focus.trim().toLowerCase();

  switch (normalized) {
    case "center":
    case "middle":
    case "50%":
      return "(iw-ow)/2";
    case "left":
    case "left-third":
    case "third-left":
      return "(iw-ow)*0.25";
    case "far-left":
    case "leftmost":
    case "0%":
      return "0";
    case "right":
    case "right-third":
    case "third-right":
      return "(iw-ow)*0.75";
    case "far-right":
    case "rightmost":
    case "100%":
      return "(iw-ow)";
    default: {
      if (normalized.endsWith("%")) {
        const val = parseFloat(normalized.slice(0, -1));
        if (!isNaN(val)) {
          const ratio = Math.min(Math.max(val / 100, 0), 1);
          return `(iw-ow)*${ratio}`;
        }
      }
      const num = parseFloat(normalized);
      if (!isNaN(num)) {
        if (num >= 0 && num <= 1) {
          return `(iw-ow)*${num}`;
        } else if (num > 1 && num <= 100) {
          return `(iw-ow)*${num / 100}`;
        }
      }
      return "(iw-ow)/2";
    }
  }
}

export async function createShortClip(options: ClipOptions): Promise<{
  outputPath: string;
  metaPath?: string;
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  focus: string;
  crf: number;
}> {
  if (!existsSync(options.input)) {
    throw new Error(`Input video file not found: "${options.input}"`);
  }

  const startSeconds = timestampToSeconds(options.start);
  let endSeconds: number;

  if (options.end !== undefined) {
    endSeconds = timestampToSeconds(options.end);
  } else if (options.duration !== undefined) {
    const durSec = timestampToSeconds(options.duration);
    endSeconds = startSeconds + durSec;
  } else {
    throw new Error(`Either --end or --duration must be specified.`);
  }

  if (endSeconds <= startSeconds) {
    throw new Error(`End time (${endSeconds}s) must be greater than start time (${startSeconds}s)`);
  }

  const crf = options.crf ?? 20;
  if (isNaN(crf) || crf < 0 || crf > 51) {
    throw new Error(`Invalid CRF value (${options.crf}). Expected a number between 0 and 51.`);
  }

  const durationSeconds = Number((endSeconds - startSeconds).toFixed(2));
  const outDir = dirname(options.output);
  if (!existsSync(outDir)) {
    mkdirSync(outDir, { recursive: true });
  }

  // 9:16 Crop Filter + Lanczos scaling to 1080x1920 with configurable focus
  const focus = options.focus || "center";
  const xExpr = getFocusXExpression(focus);
  const vfFilter = `crop=min(iw\\,ih*9/16):min(ih\\,iw*16/9):${xExpr}:(ih-oh)/2,scale=1080:1920:flags=lanczos`;

  const ffmpegArgs = [
    "ffmpeg",
    "-y", // overwrite
    "-ss",
    startSeconds.toString(),
    "-to",
    endSeconds.toString(),
    "-i",
    options.input,
    "-vf",
    vfFilter,
    "-c:v",
    "libx264",
    "-preset",
    "fast",
    "-crf",
    crf.toString(),
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    options.output,
  ];

  await runCommand(ffmpegArgs);

  if (!existsSync(options.output)) {
    throw new Error(`FFmpeg failed to create output file at ${options.output}`);
  }

  // Save companion JSON metadata if any metadata field is provided
  let metaPath: string | undefined;
  const hasMetadata =
    options.title ||
    options.description ||
    options.score !== undefined ||
    (options.hashtags && options.hashtags.length > 0) ||
    (options.targetPlatforms && options.targetPlatforms.length > 0) ||
    options.reasoning ||
    options.transcriptExcerpt;

  if (hasMetadata) {
    metaPath = options.output.replace(/\.[^/.]+$/, ".json");
    const clipMeta: ShortClipProposal = {
      clipNumber: options.clipNumber ?? 1,
      title: options.title || "Short Clip",
      description: options.description || "",
      hashtags: options.hashtags ?? [],
      startTime: startSeconds,
      endTime: endSeconds,
      duration: durationSeconds,
      score: options.score ?? 85,
      hookReasoning: options.reasoning || "",
      transcriptExcerpt: options.transcriptExcerpt || "",
      ...(options.targetPlatforms && options.targetPlatforms.length > 0
        ? { targetPlatforms: options.targetPlatforms }
        : {}),
      focus: focus !== "center" ? focus : undefined,
      outputVideoFile: options.output,
      outputMetaFile: metaPath,
    };
    writeFileSync(metaPath, JSON.stringify(clipMeta, null, 2), "utf-8");
  }

  return {
    outputPath: options.output,
    metaPath,
    startSeconds,
    endSeconds,
    durationSeconds,
    focus,
    crf,
  };
}

// CLI handler if executed directly
if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(`
Usage: bun run src/clip.ts [options]

Cut and crop a segment into a 9:16 vertical short video (1080x1920)
for YouTube Shorts, TikTok, and Instagram Reels.

Required Options:
  --input, -i <path>         Source video file path (downloaded or local)
  --output, -o <path>        Output 9:16 video file path
  --start, -s <time>         Start timestamp (e.g. 00:45, 45, 01:12:30)

End Time (one required):
  --end, -e <time>           End timestamp (e.g. 02:15, 135)
  --duration, -d <time>      Duration in seconds (e.g. 90, 120s)

Framing & Encoding Options:
  --focus, -f <preset|ratio> Horizontal framing focus position:
                             Presets: "center" (default), "left" (or "left-third"),
                             "right" (or "right-third"), "far-left", "far-right"
                             Percentages: "25%", "35%", "70%", "0.3"
  --crf <0-51>               x264 quality factor (default: 20; lower = higher quality)

Metadata Options (optional, saves companion .json):
  --clip-number, -n <number> Clip sequence number (default: 1)
  --title <text>             Suggested clip title / hook
  --desc <text>              Suggested caption / description
  --hashtags <list>          Comma or space-separated hashtags (e.g. "#Tag1,#Tag2")
  --platforms <list>         Comma-separated target platforms (e.g. "TikTok,Instagram Reels")
  --score <number>           Hook/virality score (1-100)
  --reasoning <text>         Reason why this segment was selected
  --excerpt <text>           Transcript excerpt for this segment
  --help, -h                 Show help

Example:
  bun run src/clip.ts \\
    --input output/jNQXAC9IVRw/full_video.mp4 \\
    --start 00:01 \\
    --end 01:35 \\
    --output output/jNQXAC9IVRw/clip-1.mp4 \\
    --focus left \\
    --clip-number 1 \\
    --title "The Secret About Elephants! 🐘" \\
    --hashtags "#Wildlife,#Facts,#Reels" \\
    --platforms "YouTube Shorts,TikTok,Instagram Reels" \\
    --score 92
`);
    process.exit(0);
  }

  const getArg = (flags: string[]): string | undefined => {
    for (const flag of flags) {
      const idx = args.indexOf(flag);
      if (idx !== -1 && args[idx + 1]) return args[idx + 1];
    }
    return undefined;
  };

  const input = getArg(["--input", "-i"]);
  const output = getArg(["--output", "-o"]);
  const start = getArg(["--start", "-s"]);
  const end = getArg(["--end", "-e"]);
  const duration = getArg(["--duration", "-d"]);
  const focus = getArg(["--focus", "-f"]);
  const crfStr = getArg(["--crf"]);
  const clipNumberStr = getArg(["--clip-number", "-n"]);
  const title = getArg(["--title"]);
  const description = getArg(["--desc", "--description"]);
  const hashtagsRaw = getArg(["--hashtags", "--tags"]);
  const platformsRaw = getArg(["--platforms", "--platform"]);
  const scoreStr = getArg(["--score"]);
  const reasoning = getArg(["--reasoning"]);
  const transcriptExcerpt = getArg(["--excerpt"]);

  if (!input || !output || !start || (!end && !duration)) {
    console.error(`❌ Error: Missing required arguments (--input, --output, --start, and --end/--duration)`);
    process.exit(1);
  }

  try {
    const focusLabel = focus ? ` (focus: ${focus})` : "";
    console.log(`🎬 Cropping to 9:16${focusLabel} and clipping from ${start} to ${end || `+${duration}s`}...`);
    const res = await createShortClip({
      input,
      output,
      start,
      end,
      duration,
      focus,
      crf: crfStr ? parseInt(crfStr, 10) : undefined,
      clipNumber: clipNumberStr ? parseInt(clipNumberStr, 10) : undefined,
      title,
      description,
      hashtags: parseHashtags(hashtagsRaw),
      targetPlatforms: parseCsvList(platformsRaw),
      score: scoreStr ? parseFloat(scoreStr) : undefined,
      reasoning,
      transcriptExcerpt,
    });

    console.log(`✅ Successfully generated 9:16 short clip!`);
    console.log(`- Video: ${res.outputPath} (${res.durationSeconds}s, focus: ${res.focus}, crf: ${res.crf})`);
    if (res.metaPath) {
      console.log(`- Metadata: ${res.metaPath}`);
    }
  } catch (err: any) {
    console.error(`❌ Clip error:`, err.message);
    process.exit(1);
  }
}
