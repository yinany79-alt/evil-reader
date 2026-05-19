import { NextRequest, NextResponse } from "next/server";
import { parseArxivInput, fetchArxivMetadata } from "@/lib/arxiv";
import { createAnthropicClientWithSettings } from "@/lib/anthropic";
import { getResearchConfig } from "@/lib/data";
import type { Paper } from "@/lib/types";
import { type Language, prompts } from "@/lib/i18n";

export async function GET(req: NextRequest) {
  const rawId = req.nextUrl.searchParams.get("id");
  if (!rawId) {
    return NextResponse.json({ error: "Missing id parameter" }, { status: 400 });
  }

  const arxivId = parseArxivInput(rawId);
  if (!arxivId) {
    return NextResponse.json({ error: "Invalid arXiv ID or URL" }, { status: 400 });
  }

  try {
    const meta = await fetchArxivMetadata(arxivId);
    if (!meta) {
      return NextResponse.json(
        { error: "Paper not found on arXiv" },
        { status: 404 }
      );
    }

    const config = await getResearchConfig();
    const lang: Language = config.language === "en" ? "en" : "zh";

    // Generate localized summary via Claude
    let summary = meta.abstract;
    try {
      const { client, model } = await createAnthropicClientWithSettings();
      const response = await client.messages.create({
        model,
        max_tokens: 512,
        messages: [
          {
            role: "user",
            content: prompts.summary[lang](meta.title, meta.abstract),
          },
        ],
      });
      const text =
        response.content[0].type === "text" ? response.content[0].text : "";
      if (text) summary = text;
    } catch {
      // Use original abstract as fallback
    }

    const paper: Paper = {
      arxiv_id: arxivId,
      title: meta.title,
      authors: meta.authors,
      affiliations: [],
      summary,
      original_abstract: meta.abstract,
      highlights: undefined,
      images: [],
      published_date: meta.published.slice(0, 10),
      categories: meta.categories,
      matched_domain: "lookup",
      matched_keywords: [],
      scores: {
        relevance: 5,
        recency: 5,
        popularity: 5,
        quality: 5,
        recommendation: 5,
      },
      pdf_url: `https://arxiv.org/pdf/${arxivId}.pdf`,
      arxiv_url: `https://arxiv.org/abs/${arxivId}`,
    };

    return NextResponse.json(paper);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Lookup failed: ${message}` },
      { status: 500 }
    );
  }
}
