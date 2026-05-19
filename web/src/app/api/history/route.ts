import { NextRequest, NextResponse } from "next/server";
import {
  getBookmarks,
  getRepresentativeCacheForDate,
  listAnalyzedIds,
  listCachedDates,
} from "@/lib/data";
import type { HistoryDay, HistoryResponse } from "@/lib/types";

const MAX_TITLES_PER_DAY = 12;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const days = Math.max(1, Math.min(365, Number(searchParams.get("days") ?? "30")));

  try {
    const [allDates, bookmarks, analyzedList] = await Promise.all([
      listCachedDates(),
      getBookmarks(),
      listAnalyzedIds(),
    ]);

    const bookmarkedSet = new Set(bookmarks.bookmarks.map((b) => b.arxivId));
    const analyzedSet = new Set(analyzedList);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days + 1);
    const cutoff = cutoffDate.toISOString().slice(0, 10);

    const recent = allDates.filter((d) => d >= cutoff);

    const dayResults = await Promise.all(
      recent.map(async (date): Promise<HistoryDay | null> => {
        const cached = await getRepresentativeCacheForDate(date);
        if (!cached) return null;
        const titles = cached.papers.slice(0, MAX_TITLES_PER_DAY).map((p) => ({
          arxivId: p.arxiv_id,
          title: p.title,
          summary: p.summary ?? "",
          domain: p.matched_domain,
          analyzed: analyzedSet.has(p.arxiv_id),
          bookmarked: bookmarkedSet.has(p.arxiv_id),
        }));
        const analyzedCount = titles.filter((t) => t.analyzed).length;
        const bookmarkedCount = titles.filter((t) => t.bookmarked).length;
        return {
          date,
          count: cached.papers.length,
          analyzedCount,
          bookmarkedCount,
          titles,
        };
      })
    );

    const payload: HistoryResponse = {
      days: dayResults.filter((d): d is HistoryDay => d !== null),
    };

    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to read history: ${message}` },
      { status: 500 }
    );
  }
}
