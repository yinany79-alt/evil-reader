import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const CONFIG_PATH = path.join(process.cwd(), "..", "config.yaml");

export async function POST(req: NextRequest) {
  try {
    const { content } = await req.json();
    if (!content || typeof content !== "string") {
      return NextResponse.json({ error: "Missing content" }, { status: 400 });
    }

    // Basic YAML validation: must contain research_domains
    if (!content.includes("research_domains")) {
      return NextResponse.json(
        { error: "Invalid config: missing research_domains" },
        { status: 400 }
      );
    }

    await fs.writeFile(CONFIG_PATH, content, "utf-8");
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Import failed: ${message}` }, { status: 500 });
  }
}
