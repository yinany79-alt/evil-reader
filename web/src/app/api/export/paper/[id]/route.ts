import { NextRequest, NextResponse } from "next/server";
import { getCachedAnalysis, getResearchConfig } from "@/lib/data";
import { listCachedDates, getCachedPapers } from "@/lib/data";
import { generatePaperNote, safeFilename } from "@/lib/markdown";
import { type Language } from "@/lib/i18n";
import { promises as fs } from "fs";
import path from "path";
import type { Paper, PaperAnalysis } from "@/lib/types";

const PROJECT_ROOT = path.join(process.cwd(), "..");
const NOTES_DIR = path.join(PROJECT_ROOT, "data", "paper_notes");

function sanitizeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export async function GET(
  req: NextRequest,
  ctx: RouteContext<"/api/export/paper/[id]">
) {
  const { id } = await ctx.params;
  const arxivId = decodeURIComponent(id);
  const saveToVault = req.nextUrl.searchParams.get("save") === "true";

  try {
    const config = await getResearchConfig();
    const lang: Language = config.language === "en" ? "en" : "zh";

    // Try deep analysis note first
    const notePath = path.join(NOTES_DIR, `${sanitizeId(arxivId)}.md`);
    try {
      const deepMd = await fs.readFile(notePath, "utf-8");
      if (deepMd) {
        const filename = `${sanitizeId(arxivId)}.md`;
        if (saveToVault && config.vault_path) {
          const papersDir = config.papers_dir || "Papers";
          const dir = path.join(config.vault_path, papersDir);
          await fs.mkdir(dir, { recursive: true });
          await fs.writeFile(path.join(dir, filename), deepMd, "utf-8");
        }
        return new NextResponse(deepMd, {
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            "Content-Disposition": `attachment; filename="${encodeURIComponent(filename)}"`,
          },
        });
      }
    } catch {
      // No deep analysis, fall through to generated note
    }

    // Find paper in cache
    let paper: Paper | null = null;
    const dates = await listCachedDates();
    for (const date of dates) {
      const cached = await getCachedPapers(date);
      if (cached?.papers) {
        const found = cached.papers.find((p) => p.arxiv_id === arxivId);
        if (found) { paper = found; break; }
      }
    }

    if (!paper) {
      return NextResponse.json({ error: "Paper not found in cache" }, { status: 404 });
    }

    // Get analysis
    const cacheId = `${arxivId}_${lang}`;
    let analysis: PaperAnalysis | null | undefined = await getCachedAnalysis(cacheId).catch(() => null);
    if (!analysis && paper.highlights) {
      analysis = paper.highlights;
    }

    const md = generatePaperNote(paper, analysis, lang);
    const filename = `${safeFilename(paper.title)}.md`;

    // Optionally save to vault
    if (saveToVault && config.vault_path) {
      const papersDir = config.papers_dir || "Papers";
      const dir = path.join(config.vault_path, papersDir);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, filename), md, "utf-8");
    }

    return new NextResponse(md, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(filename)}"`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Export failed: ${message}` }, { status: 500 });
  }
}
