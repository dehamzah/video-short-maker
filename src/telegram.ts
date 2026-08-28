#!/usr/bin/env bun
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { extractVideoId, getOutputDir, secondsToTimestamp } from "./utils.ts";
import type { ShortsSummary, ShortClipProposal } from "./types.ts";

export interface TelegramConfig {
  botToken: string;
  chatId: string | number;
}

export interface SendMessageOptions {
  text: string;
  parseMode?: "HTML" | "MarkdownV2" | "Markdown";
  disableWebPagePreview?: boolean;
}

export interface SendVideoOptions {
  videoPath: string;
  caption?: string;
  parseMode?: "HTML" | "MarkdownV2" | "Markdown";
  supportsStreaming?: boolean;
}

/**
 * Helper to escape HTML special characters for Telegram HTML parse mode.
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Truncates caption to Telegram limit (1024 characters).
 */
export function truncateCaption(caption: string, maxLen = 1024): string {
  if (caption.length <= maxLen) return caption;
  return caption.slice(0, maxLen - 3) + "...";
}

/**
 * Sends a plain text or HTML message via Telegram Bot API.
 */
export async function sendTelegramMessage(
  config: TelegramConfig,
  options: SendMessageOptions
): Promise<any> {
  const url = `https://api.telegram.org/bot${config.botToken}/sendMessage`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: config.chatId,
      text: options.text,
      parse_mode: options.parseMode || "HTML",
      disable_web_page_preview: options.disableWebPagePreview ?? false,
    }),
  });

  const data = (await response.json()) as any;
  if (!response.ok || !data.ok) {
    throw new Error(
      `Telegram sendMessage failed: ${data.description || response.statusText} (Error Code: ${data.error_code || response.status})`
    );
  }
  return data.result;
}

/**
 * Sends a video file via Telegram Bot API with multipart/form-data.
 */
export async function sendTelegramVideo(
  config: TelegramConfig,
  options: SendVideoOptions
): Promise<any> {
  if (!existsSync(options.videoPath)) {
    throw new Error(`Video file not found: ${options.videoPath}`);
  }

  const file = Bun.file(options.videoPath);
  const fileSizeMB = file.size / (1024 * 1024);

  // Telegram Bot API standard file size limit is 50MB
  if (fileSizeMB > 50) {
    console.warn(
      `⚠️ Warning: Video file size is ${fileSizeMB.toFixed(1)}MB. Telegram standard bot upload limit is 50MB.`
    );
  }

  const formData = new FormData();
  formData.append("chat_id", String(config.chatId));
  formData.append("video", file, basename(options.videoPath));
  formData.append("supports_streaming", "true");

  if (options.caption) {
    formData.append("caption", truncateCaption(options.caption, 1024));
    if (options.parseMode) {
      formData.append("parse_mode", options.parseMode);
    }
  }

  const url = `https://api.telegram.org/bot${config.botToken}/sendVideo`;
  const response = await fetch(url, {
    method: "POST",
    body: formData,
  });

  const data = (await response.json()) as any;
  if (!response.ok || !data.ok) {
    throw new Error(
      `Telegram sendVideo failed: ${data.description || response.statusText} (Error Code: ${data.error_code || response.status})`
    );
  }
  return data.result;
}

/**
 * Formats a clean HTML caption for a short video clip.
 */
export function formatClipCaption(
  clip: Partial<ShortClipProposal>,
  index = 1,
  sourceUrl?: string
): string {
  const parts: string[] = [];

  const title = clip.title ? escapeHtml(clip.title) : `YouTube Short #${index}`;
  parts.push(`🎬 <b>${title}</b>`);

  if (clip.score !== undefined) {
    parts.push(`⭐ <b>Virality Score:</b> ${clip.score}/100`);
  }

  if (clip.duration !== undefined) {
    const timeInfo =
      clip.startTime !== undefined && clip.endTime !== undefined
        ? ` (${secondsToTimestamp(clip.startTime)} - ${secondsToTimestamp(clip.endTime)})`
        : "";
    parts.push(`⏱️ <b>Duration:</b> ${clip.duration}s${timeInfo}`);
  }

  if (clip.description) {
    parts.push(`\n📝 <i>${escapeHtml(clip.description)}</i>`);
  }

  if (clip.hashtags && clip.hashtags.length > 0) {
    const tags = clip.hashtags
      .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`))
      .join(" ");
    parts.push(`\n🏷️ ${escapeHtml(tags)}`);
  }

  if (sourceUrl) {
    parts.push(`\n🔗 <a href="${escapeHtml(sourceUrl)}">Watch Full Video</a>`);
  }

  return parts.join("\n");
}

/**
 * Formats summary header message for a batch of shorts.
 */
export function formatSummaryHeader(summary: ShortsSummary): string {
  const lines: string[] = [
    `🚀 <b>YouTube Shorts Batch Ready!</b>\n`,
    `📹 <b>Source:</b> <a href="${escapeHtml(summary.sourceUrl)}">${escapeHtml(summary.sourceTitle)}</a>`,
    `🔢 <b>Total Clips:</b> ${summary.clips.length}`,
    `📅 <b>Date:</b> ${escapeHtml(summary.generatedAt)}`,
    `\n<i>Uploading clips below... ⬇️</i>`,
  ];
  return lines.join("\n");
}

/**
 * Main function to upload single clip or entire batch of clips for a video.
 */
export async function sendShortsToTelegram(options: {
  videoId?: string;
  clipPath?: string;
  token?: string;
  chatId?: string;
  sendHeader?: boolean;
}): Promise<{ sentCount: number }> {
  const token = options.token || process.env.TELEGRAM_BOT_TOKEN;
  const chatId = options.chatId || process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    throw new Error(
      `Telegram credentials missing!\nPlease define TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in your .env file or pass them via --token and --chat-id.`
    );
  }

  const config: TelegramConfig = { botToken: token, chatId };

  // Mode 1: Send single clip file directly
  if (options.clipPath) {
    if (!existsSync(options.clipPath)) {
      throw new Error(`Clip file not found: ${options.clipPath}`);
    }

    console.log(`📤 Sending single clip: ${options.clipPath}`);

    // Check companion json
    let clipMeta: Partial<ShortClipProposal> = {};
    const companionJson = options.clipPath.replace(/\.[^/.]+$/, ".json");
    if (existsSync(companionJson)) {
      try {
        clipMeta = JSON.parse(readFileSync(companionJson, "utf-8"));
      } catch {
        // ignore parse error
      }
    }

    const caption = formatClipCaption(clipMeta);
    await sendTelegramVideo(config, {
      videoPath: options.clipPath,
      caption,
      parseMode: "HTML",
    });

    console.log(`✅ Successfully sent ${basename(options.clipPath)} to Telegram!`);
    return { sentCount: 1 };
  }

  // Mode 2: Send all clips for a video ID
  if (!options.videoId) {
    throw new Error(`Either video ID or --clip path must be provided.`);
  }

  const cleanVideoId = extractVideoId(options.videoId);
  const outDir = getOutputDir(cleanVideoId);

  const summaryPath = join(outDir, "shorts-summary.json");
  let summary: ShortsSummary | undefined;

  if (existsSync(summaryPath)) {
    try {
      summary = JSON.parse(readFileSync(summaryPath, "utf-8"));
    } catch (e: any) {
      console.warn(`⚠️ Could not parse shorts-summary.json: ${e.message}`);
    }
  }

  // Send summary intro header if available and requested
  if (summary && options.sendHeader !== false) {
    try {
      console.log(`📨 Sending batch summary header message...`);
      await sendTelegramMessage(config, {
        text: formatSummaryHeader(summary),
        parseMode: "HTML",
      });
    } catch (err: any) {
      console.warn(`⚠️ Failed to send summary header: ${err.message}`);
    }
  }

  let clipsToSend: Array<{ videoPath: string; meta?: Partial<ShortClipProposal>; index: number }> = [];

  if (summary && summary.clips && summary.clips.length > 0) {
    clipsToSend = summary.clips.map((clip, idx) => ({
      videoPath: clip.outputVideoFile && existsSync(clip.outputVideoFile)
        ? clip.outputVideoFile
        : join(outDir, `clip-${clip.clipNumber || idx + 1}.mp4`),
      meta: clip,
      index: clip.clipNumber || idx + 1,
    }));
  } else {
    // Fallback: Scan directory for clip-*.mp4 files
    const files = readdirSync(outDir).filter((f) => /^clip-.*\.mp4$/i.test(f));
    clipsToSend = files.map((file, idx) => {
      const vPath = join(outDir, file);
      const jPath = join(outDir, file.replace(/\.mp4$/i, ".json"));
      let meta: Partial<ShortClipProposal> = {};
      if (existsSync(jPath)) {
        try {
          meta = JSON.parse(readFileSync(jPath, "utf-8"));
        } catch {}
      }
      return {
        videoPath: vPath,
        meta,
        index: idx + 1,
      };
    });
  }

  if (clipsToSend.length === 0) {
    throw new Error(`No short video clips found in output directory: ${outDir}`);
  }

  let sentCount = 0;
  for (const item of clipsToSend) {
    if (!existsSync(item.videoPath)) {
      console.warn(`⚠️ Skipping missing clip file: ${item.videoPath}`);
      continue;
    }

    const caption = formatClipCaption(
      item.meta || {},
      item.index,
      summary?.sourceUrl
    );

    console.log(`📤 Sending Clip #${item.index} (${basename(item.videoPath)})...`);
    await sendTelegramVideo(config, {
      videoPath: item.videoPath,
      caption,
      parseMode: "HTML",
    });

    console.log(`✅ Clip #${item.index} sent!`);
    sentCount++;

    // Small delay between uploads to avoid Telegram rate limits
    if (sentCount < clipsToSend.length) {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  console.log(`\n🎉 Successfully sent all ${sentCount} clip(s) to Telegram!`);
  return { sentCount };
}

// CLI handler if executed directly
if (import.meta.main) {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(`
Usage: bun run src/telegram.ts [video-id-or-url] [options]

Send generated 9:16 Shorts to Telegram using a Telegram Bot.

Arguments / Options:
  <video-id-or-url>          YouTube Video ID or URL (sends all clips in output/<videoId>)
  --clip, -c <path>          Path to a specific video clip file (e.g. output/xxx/clip-1.mp4)
  --token, -t <token>        Telegram Bot Token (default: process.env.TELEGRAM_BOT_TOKEN)
  --chat-id, -chat <id>      Telegram Chat ID / Channel ID (default: process.env.TELEGRAM_CHAT_ID)
  --no-header                Skip sending the initial batch summary text message
  --help, -h                 Show this help message

Environment Variables (.env):
  TELEGRAM_BOT_TOKEN         Bot token from @BotFather
  TELEGRAM_CHAT_ID           Target chat ID, group ID, or channel (@channelname or numeric ID)

Examples:
  # Send all clips generated for a video
  bun run src/telegram.ts https://www.youtube.com/watch?v=jNQXAC9IVRw

  # Send all clips using plain Video ID
  bun run src/telegram.ts jNQXAC9IVRw

  # Send a single clip file
  bun run src/telegram.ts --clip output/jNQXAC9IVRw/clip-1.mp4

  # Pass token and chat ID explicitly
  bun run src/telegram.ts jNQXAC9IVRw --token "123456:ABC-DEF..." --chat-id "-100123456789"
`);
    process.exit(0);
  }

  const getArg = (flags: string[]): string | undefined => {
    for (const flag of flags) {
      const idx = args.indexOf(flag);
      if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith("-")) {
        return args[idx + 1];
      }
    }
    return undefined;
  };

  const clipPath = getArg(["--clip", "-c", "--file", "-f"]);
  const token = getArg(["--token", "-t"]);
  const chatId = getArg(["--chat-id", "-chat", "-g"]);
  const sendHeader = !args.includes("--no-header");

  // Positional argument for video ID/URL if not a flag
  let videoId = getArg(["--video-id", "-v", "--id"]);
  if (!videoId && !clipPath) {
    const firstNonFlag = args.find((arg) => !arg.startsWith("-"));
    if (firstNonFlag) {
      videoId = firstNonFlag;
    }
  }

  try {
    await sendShortsToTelegram({
      videoId,
      clipPath,
      token,
      chatId,
      sendHeader,
    });
  } catch (err: any) {
    console.error(`\n❌ Error: ${err.message}`);
    process.exit(1);
  }
}
