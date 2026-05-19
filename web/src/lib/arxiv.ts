/**
 * Parse user input (URL, PDF URL, plain ID, old-style ID) into an arXiv ID.
 * Returns null if input is invalid.
 */
export function parseArxivInput(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Full arXiv URL: https://arxiv.org/abs/2401.12345v2
  let match = trimmed.match(
    /^https?:\/\/arxiv\.org\/abs\/([0-9]{4}\.[0-9]{4,5}(?:v[0-9]+)?|[a-z-]+\/[0-9]{7})/i
  );
  if (match) return match[1].replace(/v[0-9]+$/, "");

  // PDF URL: https://arxiv.org/pdf/2401.12345.pdf
  match = trimmed.match(
    /^https?:\/\/arxiv\.org\/pdf\/([0-9]{4}\.[0-9]{4,5}(?:v[0-9]+)?|[a-z-]+\/[0-9]{7})(?:\.pdf)?/i
  );
  if (match) return match[1].replace(/v[0-9]+$/, "");

  // Plain new-style ID: 2401.12345 or 2401.12345v2
  match = trimmed.match(/^([0-9]{4}\.[0-9]{4,5})(?:v[0-9]+)?$/);
  if (match) return match[1];

  // Old-style ID: hep-th/9901001
  match = trimmed.match(/^([a-z-]+\/[0-9]{7})$/i);
  if (match) return match[1];

  return null;
}

export interface ArxivMetadata {
  title: string;
  abstract: string;
  authors: string[];
  categories: string[];
  published: string;
}

/**
 * Fetch paper metadata from arXiv API.
 * Returns null if paper not found or API fails.
 */
export async function fetchArxivMetadata(
  arxivId: string
): Promise<ArxivMetadata | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(
        `https://export.arxiv.org/api/query?id_list=${encodeURIComponent(arxivId)}`
      );
      const xml = await res.text();

      if (xml.includes("Rate exceeded")) {
        await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
        continue;
      }

      // Check if entry exists
      if (xml.includes("<opensearch:totalResults>0</opensearch:totalResults>")) {
        return null;
      }

      const titleMatch = xml.match(/<title[^>]*>([\s\S]*?)<\/title>/g);
      const title =
        titleMatch && titleMatch.length > 1
          ? titleMatch[1].replace(/<\/?title[^>]*>/g, "").trim()
          : "";

      const summaryMatch = xml.match(/<summary[^>]*>([\s\S]*?)<\/summary>/);
      const abstract = summaryMatch ? summaryMatch[1].trim() : "";

      const authorMatches = xml.matchAll(/<name>([\s\S]*?)<\/name>/g);
      const authors = [...authorMatches].map((m) => m[1].trim());

      const categoryMatches = xml.matchAll(
        /<category[^>]*term="([^"]*)"[^>]*>/g
      );
      const categories = [...categoryMatches].map((m) => m[1]);

      const publishedMatch = xml.match(
        /<published[^>]*>([\s\S]*?)<\/published>/
      );
      const published = publishedMatch ? publishedMatch[1].trim() : "";

      if (!title && !abstract) return null;

      return { title, abstract, authors, categories, published };
    } catch {
      continue;
    }
  }
  return null;
}
