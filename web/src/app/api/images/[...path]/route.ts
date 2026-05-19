import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const PROJECT_ROOT = path.join(process.cwd(), "..");
const IMAGES_DIR = path.join(PROJECT_ROOT, "data", "paper_images");
const NOTES_DIR = path.join(PROJECT_ROOT, "data", "paper_notes");

const MIME_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<"/api/images/[...path]">
) {
  const params = await ctx.params;
  const segments = params.path;

  for (const seg of segments) {
    if (seg.includes("..") || seg.includes("/") || seg.includes("\\")) {
      return new NextResponse("Forbidden", { status: 403 });
    }
  }

  // Try paper_notes/{arxivId}/images/ first, then fall back to paper_images
  const candidates: string[] = [];
  if (segments.length >= 2) {
    // e.g. /api/images/2605.12411v1/architecture.png → paper_notes/2605.12411v1/images/architecture.png
    const [noteId, ...rest] = segments;
    candidates.push(path.join(NOTES_DIR, noteId, "images", ...rest));
  }
  candidates.push(path.join(IMAGES_DIR, ...segments));

  for (const filePath of candidates) {
    try {
      const data = await fs.readFile(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || "application/octet-stream";
      return new NextResponse(data, {
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=86400",
        },
      });
    } catch {
      continue;
    }
  }

  return new NextResponse("Not Found", { status: 404 });
}
