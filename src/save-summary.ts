#!/usr/bin/env bun
import { extractVideoId, getOutputDir, secondsToTimestamp } from "./utils.ts";
import type { ShortsSummary, ShortClipProposal } from "./types.ts";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function generateMarkdownReport(summary: ShortsSummary): string {
  let md = `# 🎬 YouTube Shorts Summary: ${summary.sourceTitle}\n\n`;
  md += `- **Source URL**: ${summary.sourceUrl}\n`;
  md += `- **Generated At**: ${summary.generatedAt}\n`;
  md += `- **Total Clips Created**: ${summary.clips.length}\n\n`;
  md += `---\n\n`;

  summary.clips.forEach((clip, index) => {
    md += `### 📱 Clip #${clip.clipNumber || index + 1}: ${clip.title}\n\n`;
    md += `- **Score**: ⭐ **${clip.score}/100**\n`;
    md += `- **Timestamps**: \`${secondsToTimestamp(clip.startTime)}\` -> \`${secondsToTimestamp(clip.endTime)}\` (${clip.duration}s)\n`;
    md += `- **Video File**: \`${clip.outputVideoFile || "N/A"}\`\n`;
    md += `- **Hook Reasoning**: ${clip.hookReasoning}\n\n`;
    md += `**📝 Suggested Description & Hashtags:**\n`;
    md += `> ${clip.description}\n>\n> ${clip.hashtags?.join(" ") || "#Shorts #Viral"}\n\n`;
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
