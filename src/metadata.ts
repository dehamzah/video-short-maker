#!/usr/bin/env bun
import { extractVideoId, getOutputDir, runCommand, secondsToTimestamp } from "./utils.ts";
import type { VideoMetadata } from "./types.ts";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

export async function fetchMetadata(urlOrId: string, options: { save?: boolean } = {}): Promise<VideoMetadata> {
  const videoId = extractVideoId(urlOrId);
  const targetUrl = `https://www.youtube.com/watch?v=${videoId}`;

  const { stdout } = await runCommand([
    "yt-dlp",
    "--dump-json",
    "--skip-download",
    "--no-warnings",
    targetUrl,
  ]);

  const raw = JSON.parse(stdout);

  const metadata: VideoMetadata = {
    id: raw.id || videoId,
    title: raw.title || "",
    channel: raw.uploader || raw.channel || "",
    channelUrl: raw.uploader_url || raw.channel_url,
    description: raw.description || "",
    duration: raw.duration || 0,
    durationString: secondsToTimestamp(raw.duration || 0),
    uploadDate: raw.upload_date,
    viewCount: raw.view_count,
    tags: raw.tags || [],
    thumbnail: raw.thumbnail,
    webpageUrl: raw.webpage_url || targetUrl,
  };

  if (options.save) {
    const outDir = getOutputDir(videoId);
    const metaPath = join(outDir, "metadata.json");
    writeFileSync(metaPath, JSON.stringify(metadata, null, 2), "utf-8");
  }

  return metadata;
}

// CLI handler if executed directly
if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(`
Usage: bun run src/metadata.ts <YouTube-URL-or-ID> [options]

Options:
  --save, -s        Save metadata to output/<videoId>/metadata.json
  --json            Output raw JSON (default)
  --summary         Output human-readable summary
  --help, -h        Show help

Example:
  bun run src/metadata.ts "https://www.youtube.com/watch?v=dQw4w9WgXcQ" --save
`);
    process.exit(0);
  }

  const urlOrId = args.find((a) => !a.startsWith("-")) || "";
  const save = args.includes("--save") || args.includes("-s");
  const summary = args.includes("--summary");

  try {
    const meta = await fetchMetadata(urlOrId, { save });
    if (summary) {
      console.log(`\n📹 Video Metadata:`);
      console.log(`- Title: ${meta.title}`);
      console.log(`- Channel: ${meta.channel}`);
      console.log(`- Duration: ${meta.durationString} (${meta.duration}s)`);
      console.log(`- Views: ${meta.viewCount?.toLocaleString() ?? "N/A"}`);
      console.log(`- URL: ${meta.webpageUrl}`);
      if (save) {
        console.log(`- Saved to: output/${meta.id}/metadata.json`);
      }
    } else {
      console.log(JSON.stringify(meta, null, 2));
    }
  } catch (err: any) {
    console.error(`❌ Error fetching metadata:`, err.message);
    process.exit(1);
  }
}
