import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Extracts YouTube Video ID from various URL formats or returns the ID if already plain ID.
 */
export function extractVideoId(urlOrId: string): string {
  const cleanInput = urlOrId.trim();
  const regExp = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/;
  const match = cleanInput.match(regExp);
  if (match && match[1]) {
    return match[1];
  }
  if (/^[\w-]{11}$/.test(cleanInput)) {
    return cleanInput;
  }
  throw new Error(`Invalid YouTube URL or Video ID: "${urlOrId}"`);
}

/**
 * Converts seconds to "HH:MM:SS.mmm" or "MM:SS"
 */
export function secondsToTimestamp(seconds: number, includeMs = false): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);

  const formattedHours = hrs > 0 ? `${hrs.toString().padStart(2, "0")}:` : "";
  const formattedMins = mins.toString().padStart(2, "0");
  const formattedSecs = secs.toString().padStart(2, "0");

  if (includeMs) {
    return `${formattedHours}${formattedMins}:${formattedSecs}.${ms.toString().padStart(3, "0")}`;
  }
  return `${formattedHours}${formattedMins}:${formattedSecs}`;
}

/**
 * Converts time string ("HH:MM:SS", "MM:SS", "120.5", or "120s") to seconds
 */
export function timestampToSeconds(timeStr: string | number): number {
  if (typeof timeStr === "number") return timeStr;
  const clean = timeStr.trim().replace(/s$/i, "");
  
  if (/^\d+(\.\d+)?$/.test(clean)) {
    return parseFloat(clean);
  }

  const parts = clean.split(":").map(Number);
  if (parts.some(isNaN)) {
    throw new Error(`Invalid time format: "${timeStr}". Expected HH:MM:SS, MM:SS, or seconds.`);
  }

  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  } else if (parts.length === 1) {
    return parts[0];
  }

  throw new Error(`Invalid time format: "${timeStr}"`);
}

/**
 * Ensures the output directory for a specific video ID exists and returns the path.
 */
export function getOutputDir(videoId: string, baseDir = "output"): string {
  const dir = join(process.cwd(), baseDir, videoId);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  return dir;
}

/**
 * Executes a CLI command using Bun.spawn and captures output.
 */
export async function runCommand(
  command: string[],
  options: { silent?: boolean; cwd?: string } = {}
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const proc = Bun.spawn(command, {
    cwd: options.cwd || process.cwd(),
    stdout: "pipe",
    stderr: "pipe",
  });

  const stdoutText = await new Response(proc.stdout).text();
  const stderrText = await new Response(proc.stderr).text();
  const exitCode = await proc.exited;

  if (exitCode !== 0 && !options.silent) {
    const errorDetail = stderrText.trim() || stdoutText.trim() || `Exit code ${exitCode}`;
    throw new Error(`Command failed: ${command.join(" ")}\n${errorDetail}`);
  }

  return { stdout: stdoutText, stderr: stderrText, exitCode };
}
