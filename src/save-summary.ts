#!/usr/bin/env bun
import { getOutputDir, secondsToTimestamp } from "./utils.ts";
import type { ShortsSummary } from "./types.ts";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function generateMarkdownReport(summary: ShortsSummary): string {
  let md = `# 🎬 Short Video Summary: ${summary.sourceTitle}\n\n`;
  md += `- **Source URL**: ${summary.sourceUrl}\n`;
  md += `- **Generated At**: ${summary.generatedAt}\n`;
  if (summary.targetPlatforms && summary.targetPlatforms.length > 0) {
    md += `- **Target Platforms**: ${summary.targetPlatforms.join(", ")}\n`;
  }
  md += `- **Total Clips Created**: ${summary.clips.length}\n\n`;
  md += `---\n\n`;

  summary.clips.forEach((clip, index) => {
    md += `### 📱 Clip #${clip.clipNumber || index + 1}: ${clip.title}\n\n`;
    md += `- **Score**: ⭐ **${clip.score}/100**\n`;
    md += `- **Timestamps**: \`${secondsToTimestamp(clip.startTime)}\` -> \`${secondsToTimestamp(clip.endTime)}\` (${clip.duration}s)\n`;
    if (clip.targetPlatforms && clip.targetPlatforms.length > 0) {
      md += `- **Target Platforms**: ${clip.targetPlatforms.join(", ")}\n`;
    }
    if (clip.focus) {
      md += `- **Framing Focus**: \`${clip.focus}\`\n`;
    }
    md += `- **Video File**: \`${clip.outputVideoFile || "N/A"}\`\n`;
    md += `- **Hook Reasoning**: ${clip.hookReasoning}\n\n`;
    md += `**📝 Suggested Caption & Hashtags:**\n`;
    md += `> ${clip.description}\n`;
    if (clip.hashtags && clip.hashtags.length > 0) {
      md += `>\n> ${clip.hashtags.join(" ")}\n`;
    }
    md += `\n`;
    if (clip.transcriptExcerpt) {
      md += `**🗣️ Transcript Excerpt:**\n`;
      md += `\`\`\`text\n${clip.transcriptExcerpt}\n\`\`\`\n\n`;
    }
    md += `---\n\n`;
  });

  return md;
}

export function saveSummary(summary: ShortsSummary): { jsonPath: string; mdPath: string } {
  const outDir = getOutputDir(summary.videoId);
  const jsonPath = join(outDir, "shorts-summary.json");
  const mdPath = join(outDir, "summary.md");

  writeFileSync(jsonPath, JSON.stringify(summary, null, 2), "utf-8");
  writeFileSync(mdPath, generateMarkdownReport(summary), "utf-8");

  return { jsonPath, mdPath };
}

// CLI handler if executed directly
if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(`
Usage: bun run src/save-summary.ts <summary-json-file>

Reads a ShortsSummary JSON file and saves structured shorts-summary.json and summary.md
`);
    process.exit(0);
  }

  const jsonFile = args[0];
  if (!existsSync(jsonFile)) {
    console.error(`❌ File not found: ${jsonFile}`);
    process.exit(1);
  }

  try {
    const raw = JSON.parse(readFileSync(jsonFile, "utf-8"));
    const { jsonPath, mdPath } = saveSummary(raw);
    console.log(`✅ Saved summary report:`);
    console.log(`- JSON: ${jsonPath}`);
    console.log(`- Markdown: ${mdPath}`);
  } catch (err: any) {
    console.error(`❌ Summary error:`, err.message);
    process.exit(1);
  }
}
