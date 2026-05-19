import { NextRequest, NextResponse } from "next/server";
import { getCachedPapers, getResearchConfig } from "@/lib/data";
import { generateDailyDigest, safeFilename } from "@/lib/markdown";
import { type Language } from "@/lib/i18n";
import { promises as fs } from "fs";
import path from "path";

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date") || new Date().toISOString().slice(0, 10);
  const saveToVault = req.nextUrl.searchParams.get("save") === "true";

  try {
    const config = await getResearchConfig();
    const lang: Language = config.language === "en" ? "en" : "zh";

    const cached = await getCachedPapers(date);
    const papers = cached?.papers || [];

    if (papers.length === 0) {
      return NextResponse.json({ error: "No papers found for this date" }, { status: 404 });
    }

    const md = generateDailyDigest(papers, date, lang);
    const filename = `daily_digest_${date}.md`;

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
