import { NextResponse } from "next/server";
import { getBookmarks, listAnalyzedIds } from "@/lib/data";
import type { StatusResponse } from "@/lib/types";

export async function GET() {
  try {
    const [bookmarks, analyzedIds] = await Promise.all([
      getBookmarks(),
      listAnalyzedIds(),
    ]);
    const payload: StatusResponse = {
      bookmarkedIds: bookmarks.bookmarks.map((b) => b.arxivId),
      analyzedIds,
    };
    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to read status: ${message}` },
      { status: 500 }
    );
  }
}
