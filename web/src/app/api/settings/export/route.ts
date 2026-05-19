import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const CONFIG_PATH = path.join(process.cwd(), "..", "config.yaml");

export async function GET() {
  try {
    const content = await fs.readFile(CONFIG_PATH, "utf-8");
    return new NextResponse(content, {
      headers: {
        "Content-Type": "text/yaml; charset=utf-8",
        "Content-Disposition": 'attachment; filename="config.yaml"',
      },
    });
  } catch {
    return NextResponse.json({ error: "Config file not found" }, { status: 404 });
  }
}
