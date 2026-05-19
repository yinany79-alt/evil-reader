"use client";

import { useState, useCallback } from "react";
import { useLanguage } from "@/components/LanguageContext";
import { useToast } from "@/components/Toast";
import { lookupPaper, submitFeedback } from "@/lib/api";
import { parseArxivInput } from "@/lib/arxiv";
import type { Paper } from "@/lib/types";
import PaperCard from "@/components/PaperCard";
import { Search, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function AnalyzePage() {
  const { t } = useLanguage();
  const toast = useToast();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [paper, setPaper] = useState<Paper | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleLookup = useCallback(async () => {
    const arxivId = parseArxivInput(input);
    if (!arxivId) {
      setError(t("analyze.invalidId"));
      return;
    }

    setLoading(true);
    setError(null);
    setPaper(null);

    try {
      const result = await lookupPaper(arxivId);
      setPaper(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      if (message.includes("not found") || message.includes("404")) {
        setError(t("analyze.notFound"));
      } else {
        setError(t("analyze.error"));
      }
    } finally {
      setLoading(false);
    }
  }, [input, t]);

  const handleFeedback = useCallback(
    async (rating: "like" | "neutral" | "dislike" | undefined) => {
      if (!paper) return;

      if (rating !== undefined) {
        setPaper({ ...paper, feedback: rating });
        try {
          await submitFeedback(paper, rating, new Date().toISOString().slice(0, 10));
          toast({ type: "success", message: "Feedback saved" });
        } catch {
          setPaper({ ...paper, feedback: undefined });
        }
      } else {
        setPaper({ ...paper, feedback: undefined });
      }
    },
    [paper, toast]
  );

  return (
    <div className="h-full flex flex-col">
      {/* Search header */}
      <div className="flex-shrink-0 px-4 lg:px-6 py-3 border-b border-[var(--surface-dark-soft)]">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-3">
            <Link
              href="/papers"
              className="text-[var(--body)] hover:text-[var(--ink)] transition-colors"
            >
              <ArrowLeft size={18} />
            </Link>
            <h1 className="text-base lg:text-lg font-display font-medium text-[var(--ink)]">
              {t("analyze.title")}
            </h1>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleLookup();
              }}
              placeholder={t("analyze.placeholder")}
              className="flex-1 px-4 py-2.5 rounded bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] text-sm text-[var(--ink)] placeholder-[var(--body)] focus:outline-none focus:border-[var(--accent-blue)] font-display"
            />
            <button
              onClick={handleLookup}
              disabled={loading || !input.trim()}
              className="px-5 py-2.5 rounded bg-[var(--ink)] text-[var(--canvas-dark)] font-mono-label text-sm disabled:opacity-50 flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Search size={16} />
              )}
              {t("analyze.lookup")}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {loading && (
          <div className="h-full flex flex-col items-center justify-center gap-4">
            <Loader2 size={32} className="text-[var(--accent-blue)] animate-spin" />
            <p className="text-sm text-[var(--body)]">{t("analyze.lookingUp")}</p>
          </div>
        )}

        {error && !loading && (
          <div className="h-full flex flex-col items-center justify-center gap-4 px-8">
            <p className="text-[var(--accent-red)] text-sm text-center">{error}</p>
            <button
              onClick={handleLookup}
              className="px-5 py-2 rounded bg-[var(--ink)] text-[var(--canvas-dark)] font-mono-label text-sm"
            >
              {t("analyze.lookup")}
            </button>
          </div>
        )}

        {paper && !loading && !error && (
          <div className="h-full">
            <PaperCard paper={paper} onFeedback={handleFeedback} />
          </div>
        )}

        {!paper && !loading && !error && (
          <div className="h-full flex flex-col items-center justify-center gap-4">
            <Search size={48} className="text-[var(--surface-dark-soft)]" />
            <p className="text-sm text-[var(--body)] text-center max-w-sm">
              {t("analyze.placeholder")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
