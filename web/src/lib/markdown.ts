import type { Paper, PaperAnalysis } from "@/lib/types";
import type { Language } from "@/lib/i18n";

function safeFilename(title: string): string {
  return title
    .replace(/[/\\?%*:|"<>]/g, "")
    .replace(/\s+/g, "_")
    .slice(0, 100);
}

export function generatePaperNote(
  paper: Paper,
  analysis: PaperAnalysis | null | undefined,
  language: Language
): string {
  const lang = language === "en" ? "en" : "zh";
  const date = new Date().toISOString().slice(0, 10);

  const frontmatter = [
    "---",
    `title: "${paper.title.replace(/"/g, '\\"')}"`,
    `arxiv_id: "${paper.arxiv_id}"`,
    `date: ${date}`,
    `published: ${paper.published_date}`,
    `domain: "${paper.matched_domain}"`,
    `categories: [${paper.categories.map((c) => `"${c}"`).join(", ")}]`,
    `keywords: [${paper.matched_keywords.map((k) => `"${k}"`).join(", ")}]`,
    `score: ${paper.scores.recommendation}`,
    `authors: [${paper.authors.slice(0, 5).map((a) => `"${a}"`).join(", ")}]`,
    "status: unread",
    "---",
  ].join("\n");

  const sections: string[] = [frontmatter, ""];

  // Links
  sections.push(
    lang === "zh" ? "## 链接" : "## Links",
    `- [arXiv](${paper.arxiv_url})`,
    `- [PDF](${paper.pdf_url})`,
    ""
  );

  // Summary
  if (paper.summary) {
    sections.push(
      lang === "zh" ? "## 摘要" : "## Summary",
      paper.summary,
      ""
    );
  }

  // Analysis
  if (analysis) {
    sections.push(lang === "zh" ? "## 深度分析" : "## Deep Analysis");

    const fields = [
      {
        key: "contribution",
        label: lang === "zh" ? "核心贡献" : "Core Contribution",
      },
      {
        key: "innovation",
        label: lang === "zh" ? "创新点" : "Innovation",
      },
      {
        key: "method",
        label: lang === "zh" ? "方法概要" : "Method Overview",
      },
      {
        key: "results",
        label: lang === "zh" ? "关键结果" : "Key Results",
      },
    ];

    for (const field of fields) {
      const content = analysis[field.key as keyof PaperAnalysis];
      if (content) {
        sections.push(`### ${field.label}`, content, "");
      }
    }
  }

  return sections.join("\n");
}

export function generateDailyDigest(
  papers: Paper[],
  date: string,
  language: Language
): string {
  const lang = language === "en" ? "en" : "zh";
  const sections: string[] = [];

  // Frontmatter
  sections.push(
    "---",
    `title: "${lang === "zh" ? "每日论文推荐" : "Daily Paper Digest"} - ${date}"`,
    `date: ${date}`,
    `papers: ${papers.length}`,
    "type: daily-digest",
    "---",
    ""
  );

  sections.push(
    `# ${lang === "zh" ? "每日论文推荐" : "Daily Paper Digest"} - ${date}`,
    ""
  );

  // Group by domain
  const byDomain = new Map<string, Paper[]>();
  for (const paper of papers) {
    const domain = paper.matched_domain || "Other";
    if (!byDomain.has(domain)) byDomain.set(domain, []);
    byDomain.get(domain)!.push(paper);
  }

  // Table of contents
  sections.push(
    lang === "zh" ? "## 目录" : "## Table of Contents",
    ""
  );
  let idx = 1;
  for (const [domain, domainPapers] of byDomain) {
    for (const paper of domainPapers) {
      sections.push(
        `${idx}. [[${safeFilename(paper.title)}|${paper.title}]] — ${paper.scores.recommendation.toFixed(1)}`
      );
      idx++;
    }
  }
  sections.push("");

  // Details per domain
  for (const [domain, domainPapers] of byDomain) {
    sections.push(`## ${domain}`, "");
    for (const paper of domainPapers) {
      sections.push(
        `### [[${safeFilename(paper.title)}|${paper.title}]]`,
        "",
        `> ${paper.scores.recommendation.toFixed(1)} | ${paper.authors.slice(0, 3).join(", ")}${paper.authors.length > 3 ? " et al." : ""} | ${paper.published_date.slice(0, 10)}`,
        ""
      );
      if (paper.summary) {
        sections.push(paper.summary.slice(0, 300), "");
      }
      sections.push(
        `[arXiv](${paper.arxiv_url}) | [PDF](${paper.pdf_url})`,
        ""
      );
    }
  }

  return sections.join("\n");
}

export interface GraphNode {
  id: string;
  label: string;
  domain: string;
  score: number;
  url: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  type: "same_domain" | "shared_keyword";
}

export function generateGraphData(papers: Paper[]): {
  nodes: GraphNode[];
  edges: GraphEdge[];
} {
  const nodes: GraphNode[] = papers.map((p) => ({
    id: p.arxiv_id,
    label: p.title,
    domain: p.matched_domain,
    score: p.scores.recommendation,
    url: p.arxiv_url,
  }));

  const edges: GraphEdge[] = [];
  const edgeSet = new Set<string>();

  for (let i = 0; i < papers.length; i++) {
    for (let j = i + 1; j < papers.length; j++) {
      const a = papers[i];
      const b = papers[j];

      // Same domain edge
      if (a.matched_domain && a.matched_domain === b.matched_domain) {
        const key = `${a.arxiv_id}-${b.arxiv_id}-domain`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push({
            source: a.arxiv_id,
            target: b.arxiv_id,
            type: "same_domain",
          });
        }
      }

      // Shared keyword edge
      const sharedKw = a.matched_keywords.filter((kw) =>
        b.matched_keywords.includes(kw)
      );
      if (sharedKw.length > 0) {
        const key = `${a.arxiv_id}-${b.arxiv_id}-keyword`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push({
            source: a.arxiv_id,
            target: b.arxiv_id,
            type: "shared_keyword",
          });
        }
      }
    }
  }

  return { nodes, edges };
}

export { safeFilename };
