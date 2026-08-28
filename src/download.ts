#!/usr/bin/env bun
import { extractVideoId, getOutputDir, runCommand } from "./utils.ts";
import { existsSync } from "node:fs";
import { join } from "node:path";

export interface DownloadOptions {
  output?: string;
  quality?: "best" | "1080p" | "720p" | "480p";
  skipIfExists?: boolean;
}

export async function downloadVideo(
  urlOrId: string,
  options: DownloadOptions = {}
): Promise<{ videoId: string; filePath: string; skipped: boolean }> {
  const videoId = extractVideoId(urlOrId);
  const targetUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const outDir = getOutputDir(videoId);
  const defaultPath = join(outDir, "full_video.mp4");
  const targetFile = options.output ? join(process.cwd(), options.output) : defaultPath;

  if (options.skipIfExists && existsSync(targetFile)) {
    return { videoId, filePath: targetFile, skipped: true };
  }

  // Format selection for 1080p / best compatible MP4
  let formatSelector = "bv*[ext=mp4]+ba[ext=m4a]/bv*+ba/b[ext=mp4]/best";
  if (options.quality === "1080p") {
    formatSelector = "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/bv*[height<=1080]+ba/b[height<=1080][ext=mp4]/best";
  } else if (options.quality === "720p") {
    formatSelector = "bv*[height<=720][ext=mp4]+ba[ext=m4a]/bv*[height<=720]+ba/b[height<=720][ext=mp4]/best";
  } else if (options.quality === "480p") {
    formatSelector = "bv*[height<=480][ext=mp4]+ba[ext=m4a]/b[height<=480][ext=mp4]/bv*[height<=480]+ba/b/18/best";
  }

  const args = [
    "yt-dlp",
    "--force-overwrites",
    "--extractor-args",
    "youtube:player_client=web_creator,web_embedded,android,web",
    "-f",
    formatSelector,
    "--merge-output-format",
    "mp4",
    "--no-mtime",
    "-o",
    targetFile,
    targetUrl,
  ];

  await runCommand(args);

  if (!existsSync(targetFile)) {
    throw new Error(`Download completed but output file not found at: ${targetFile}`);
  }

  return { videoId, filePath: targetFile, skipped: false };
}

// CLI handler if executed directly
if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(`
Usage: bun run src/download.ts <YouTube-URL-or-ID> [options]

Options:
  --output, -o <path>    Custom output file path (default: output/<videoId>/full_video.mp4)
  --quality <q>          Quality limit: best, 1080p, 720p, 480p (default: best)
  --skip-existing, -s    Skip download if target file already exists
  --help, -h             Show help

Example:
  bun run src/download.ts "https://www.youtube.com/watch?v=jNQXAC9IVRw" --skip-existing
`);
    process.exit(0);
  }

  const urlOrId = args.find((a) => !a.startsWith("-")) || "";
  const skipIfExists = args.includes("--skip-existing") || args.includes("-s");

  let output: string | undefined;
  const outIdx = args.findIndex((a) => a === "--output" || a === "-o");
  if (outIdx !== -1 && args[outIdx + 1]) {
    output = args[outIdx + 1];
  }

  let quality: "best" | "1080p" | "720p" | "480p" = "best";
  const qIdx = args.indexOf("--quality");
  if (qIdx !== -1 && args[qIdx + 1]) {
    quality = args[qIdx + 1] as any;
  }

  try {
    console.log(`⬇️ Downloading video "${urlOrId}"...`);
    const res = await downloadVideo(urlOrId, { output, quality, skipIfExists });
    if (res.skipped) {
      console.log(`⚡ File already exists, skipped download: ${res.filePath}`);
    } else {
      console.log(`✅ Download complete: ${res.filePath}`);
    }
  } catch (err: any) {
    console.error(`❌ Download error:`, err.message);
    process.exit(1);
  }
}
