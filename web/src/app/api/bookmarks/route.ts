import { NextRequest, NextResponse } from "next/server";
import {
  getBookmarks,
  addBookmark,
  removeBookmark,
  isBookmarked,
} from "@/lib/data";
import { promises as fs } from "fs";
import path from "path";

const PROJECT_ROOT = path.join(process.cwd(), "..");
const NOTES_DIR = path.join(PROJECT_ROOT, "data", "paper_notes");

function sanitizeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export async function GET() {
  try {
    const data = await getBookmarks();
    return NextResponse.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { arxivId, title } = (await req.json()) as {
      arxivId: string;
      title: string;
    };
    if (!arxivId) {
      return NextResponse.json({ error: "arxivId required" }, { status: 400 });
    }

    // Read deep analysis markdown from paper_notes
    const notePath = path.join(NOTES_DIR, `${sanitizeId(arxivId)}.md`);
    let markdown = "";
    try {
      markdown = await fs.readFile(notePath, "utf-8");
    } catch {
      return NextResponse.json(
        { error: "No deep analysis found — run deep analysis first" },
        { status: 400 }
      );
    }

    await addBookmark({ arxivId, title: title || arxivId, markdown });
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { arxivId } = (await req.json()) as { arxivId: string };
    if (!arxivId) {
      return NextResponse.json({ error: "arxivId required" }, { status: 400 });
    }
    await removeBookmark(arxivId);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
