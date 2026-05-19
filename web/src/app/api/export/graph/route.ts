import { NextResponse } from "next/server";
import { listCachedDates, getCachedPapers, getResearchConfig } from "@/lib/data";
import { generateGraphData } from "@/lib/markdown";
import { promises as fs } from "fs";
import path from "path";

export async function GET() {
  try {
    const config = await getResearchConfig();

    // Collect all papers from all cached dates
    const allPapers = [];
    const seen = new Set<string>();
    const dates = await listCachedDates();

    for (const date of dates) {
      const cached = await getCachedPapers(date);
      if (cached?.papers) {
        for (const paper of cached.papers) {
          if (!seen.has(paper.arxiv_id)) {
            seen.add(paper.arxiv_id);
            allPapers.push(paper);
          }
        }
      }
    }

    const graphData = generateGraphData(allPapers);

    // Save to vault if configured
    if (config.vault_path) {
      const graphDir = path.join(config.vault_path, "PaperGraph");
      await fs.mkdir(graphDir, { recursive: true });
      await fs.writeFile(
        path.join(graphDir, "graph_data.json"),
        JSON.stringify(graphData, null, 2),
        "utf-8"
      );
    }

    return NextResponse.json(graphData);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Graph export failed: ${message}` }, { status: 500 });
  }
}
