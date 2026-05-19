import { NextRequest, NextResponse } from "next/server";
import { createAnthropicClientWithSettings } from "@/lib/anthropic";
import { getResearchConfig } from "@/lib/data";
import { type Language, prompts } from "@/lib/i18n";
import { promises as fs } from "fs";
import path from "path";
import { exec } from "child_process";
import { promisify } from "util";
import https from "https";
import http from "http";

const execAsync = promisify(exec);
const PROJECT_ROOT = path.join(process.cwd(), "..");
const NOTES_DIR = path.join(PROJECT_ROOT, "data", "paper_notes");
const EXTRACT_SCRIPT = path.join(
  PROJECT_ROOT,
  "extract-paper-images",
  "scripts",
  "extract_images.py"
);

type RouteContext<T extends string> = { params: Promise<{ [key in T]: string }> };

function sanitizeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function buildFrontmatter(meta: {
  title: string;
  arxivId: string;
  domain: string;
  score: number;
  authors: string[];
  categories: string[];
  keywords: string[];
}): string {
  const date = new Date().toISOString().slice(0, 10);
  return [
    "---",
    `title: "${meta.title.replace(/"/g, '\\"')}"`,
    `paper_id: "${meta.arxivId}"`,
    `date: "${date}"`,
    `domain: "${meta.domain}"`,
    `authors: [${meta.authors.slice(0, 5).map((a) => `"${a}"`).join(", ")}]`,
    `categories: [${meta.categories.map((c) => `"${c}"`).join(", ")}]`,
    `keywords: [${meta.keywords.map((k) => `"${k}"`).join(", ")}]`,
    `score: ${meta.score.toFixed(1)}`,
    `status: analyzed`,
    `created: "${date}"`,
    `updated: "${date}"`,
    "---",
    "",
  ].join("\n");
}

async function downloadFile(url: string, dest: string): Promise<void> {
  await fs.mkdir(path.dirname(dest), { recursive: true });
  return new Promise((resolve, reject) => {
    const mod = url.startsWith("https") ? https : http;
    mod.get(url, { timeout: 30000 }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        const redirectUrl = res.headers.location;
        if (redirectUrl) {
          downloadFile(redirectUrl, dest).then(resolve).catch(reject);
          return;
        }
      }
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      const stream = require("fs").createWriteStream(dest);
      res.pipe(stream);
      stream.on("finish", () => { stream.close(); resolve(); });
      stream.on("error", reject);
    }).on("error", reject);
  });
}

async function extractImages(
  arxivId: string
): Promise<{ filename: string; path: string }[]> {
  const imagesDir = path.join(NOTES_DIR, sanitizeId(arxivId), "images");
  try {
    await fs.mkdir(imagesDir, { recursive: true });

    // Download PDF as fallback for image extraction
    const cleanId = arxivId.replace(/v\d+$/, "");
    const pdfPath = path.join(imagesDir, `${sanitizeId(cleanId)}.pdf`);
    let hasPdf = false;
    try {
      await downloadFile(`https://arxiv.org/pdf/${cleanId}`, pdfPath);
      hasPdf = true;
    } catch (e) {
      console.warn(`PDF download failed for ${cleanId}:`, e instanceof Error ? e.message : e);
    }

    // Build command — pass PDF path if available
    const args = [`"${arxivId}"`, `"${imagesDir}"`, `"${path.join(imagesDir, "raw_index.md")}"`];
    if (hasPdf) args.push(`"${pdfPath}"`);

    const { stdout, stderr } = await execAsync(
      `python3 "${EXTRACT_SCRIPT}" ${args.join(" ")}`,
      { timeout: 120000, cwd: PROJECT_ROOT }
    );
    if (stdout) console.log(`[extract_images] ${stdout.trim()}`);
    if (stderr) console.warn(`[extract_images stderr] ${stderr.trim()}`);

    const files = await fs.readdir(imagesDir);
    return files
      .filter((f) => /\.(png|jpg|jpeg)$/i.test(f))
      .map((f) => ({ filename: f, path: path.join(imagesDir, f) }));
  } catch (e) {
    console.error(`Image extraction failed for ${arxivId}:`, e instanceof Error ? e.message : e);
    return [];
  }
}

// Find the end position of a section (identified by heading patterns)
// Returns the position right before the next ## heading, or end of string
function findSectionEnd(md: string, headings: string[]): number {
  let sectionStart = -1;
  for (const heading of headings) {
    const idx = md.indexOf(`\n## ${heading}`);
    if (idx >= 0) {
      sectionStart = idx;
      break;
    }
  }
  if (sectionStart < 0) return -1;

  // Find the next ## heading after this section
  const nextSection = md.indexOf("\n## ", sectionStart + 4);
  return nextSection > 0 ? nextSection : md.length;
}

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<"id">
) {
  const { id } = await ctx.params;
  const arxivId = decodeURIComponent(id);
  const notePath = path.join(NOTES_DIR, `${sanitizeId(arxivId)}.md`);

  try {
    const content = await fs.readFile(notePath, "utf-8");
    return NextResponse.json({ markdown: content, cached: true });
  } catch {
    return NextResponse.json({ markdown: null, cached: false });
  }
}

export async function POST(
  req: NextRequest,
  ctx: RouteContext<"id">
) {
  const { id } = await ctx.params;
  const arxivId = decodeURIComponent(id);

  try {
    const body = await req.json();
    const title = body.title || "";
    const abstract = body.abstract || "";
    const domain = body.domain || "";
    const score = body.score || 0;
    const authors = body.authors || [];
    const categories = body.categories || [];
    const keywords = body.keywords || [];

    if (!abstract) {
      return NextResponse.json(
        { error: "Missing abstract" },
        { status: 400 }
      );
    }

    const config = await getResearchConfig();
    const lang: Language = config.language === "en" ? "en" : "zh";
    const { client, model } = await createAnthropicClientWithSettings();

    // Generate markdown analysis
    const response = await client.messages.create({
      model,
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: prompts.detailedAnalysis[lang](title, abstract),
        },
      ],
    });

    const markdownBody =
      response.content[0].type === "text" ? response.content[0].text : "";

    // Extract images in background (don't block on this)
    const images = await extractImages(arxivId);

    // Build frontmatter
    const frontmatter = buildFrontmatter({
      title,
      arxivId,
      domain,
      score,
      authors,
      categories,
      keywords,
    });

    // Assemble final markdown
    let finalMd = `${frontmatter}# ${title}\n\n${markdownBody}`;

    // Insert images into contextually appropriate sections
    if (images.length > 0) {
      // Classify images by filename patterns
      const architectureImages = images.filter((img) =>
        /arch|framework|overview|system|pipeline|model|flow|diagram/i.test(img.filename)
      );
      const experimentImages = images.filter((img) =>
        /result|experiment|table|chart|plot|perform|comparison|benchmark|ablation|eval/i.test(img.filename)
      );
      const otherImages = images.filter(
        (img) => !architectureImages.includes(img) && !experimentImages.includes(img)
      );

      // Insert architecture images after "方法概述" section
      if (architectureImages.length > 0) {
        const imgBlock = architectureImages
          .map((img) => `\n![[${img.filename}|600]]\n\n> ${img.filename.replace(/\.[^.]+$/, "")}\n`)
          .join("\n");
        const insertAfter = findSectionEnd(finalMd, ["方法概述", "Method Overview", "方法框架"]);
        if (insertAfter > 0) {
          finalMd = finalMd.slice(0, insertAfter) + "\n" + imgBlock + finalMd.slice(insertAfter);
        }
      }

      // Insert experiment images after "实验结果" section
      if (experimentImages.length > 0) {
        const imgBlock = experimentImages
          .map((img) => `\n![[${img.filename}|600]]\n\n> ${img.filename.replace(/\.[^.]+$/, "")}\n`)
          .join("\n");
        const insertAfter = findSectionEnd(finalMd, ["实验结果", "Experimental Results", "主要结果"]);
        if (insertAfter > 0) {
          finalMd = finalMd.slice(0, insertAfter) + "\n" + imgBlock + finalMd.slice(insertAfter);
        }
      }

      // Remaining images — insert before "综合评价" section
      if (otherImages.length > 0) {
        const imgBlock = otherImages
          .map((img) => `\n![[${img.filename}|600]]\n\n> ${img.filename.replace(/\.[^.]+$/, "")}\n`)
          .join("\n");
        const lastSectionIdx = finalMd.lastIndexOf("\n## ");
        if (lastSectionIdx > 0) {
          finalMd = finalMd.slice(0, lastSectionIdx) + "\n" + imgBlock + finalMd.slice(lastSectionIdx);
        } else {
          finalMd += "\n" + imgBlock;
        }
      }
    }

    // Save to file
    await fs.mkdir(NOTES_DIR, { recursive: true });
    const notePath = path.join(NOTES_DIR, `${sanitizeId(arxivId)}.md`);
    await fs.writeFile(notePath, finalMd, "utf-8");

    return NextResponse.json({ markdown: finalMd, cached: false, imagesExtracted: images.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Deep analysis failed: ${message}` },
      { status: 500 }
    );
  }
}
