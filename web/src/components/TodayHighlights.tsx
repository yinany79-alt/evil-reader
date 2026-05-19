"use client";

import Link from "next/link";
import type { Paper } from "@/lib/types";
import { getDomainStyle } from "@/lib/icons";
import { BookOpenCheck, Bookmark, Newspaper, ArrowRight } from "lucide-react";

interface TodayHighlightsProps {
  papers: Paper[];
  date: string;
  loading: boolean;
  analyzedIds: Set<string>;
  bookmarkedIds: Set<string>;
}

export default function TodayHighlights({
  papers,
  date,
  loading,
  analyzedIds,
  bookmarkedIds,
}: TodayHighlightsProps) {
  const top = papers.slice(0, 6);

  return (
    <div className="glass-strong rounded-2xl p-5 lg:p-6 border border-[var(--accent-orange)]/30">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Newspaper size={16} className="text-[var(--accent-orange)]" />
          <span className="font-mono-label text-[11px] tracking-wider text-[var(--body)]">TODAY · {date}</span>
          {!loading && papers.length > 0 && (
            <span className="text-[11px] text-[var(--body)]">{papers.length} 篇推荐</span>
          )}
        </div>
        <Link
          href="/papers"
          className="inline-flex items-center gap-1 text-xs text-[var(--accent-periwinkle)] hover:text-[var(--ink)] transition-colors"
        >
          查看全部 <ArrowRight size={12} />
        </Link>
      </div>

      {loading && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-sm text-[var(--body)]">
            <div className="w-4 h-4 border-2 border-[var(--accent-orange)] border-t-transparent rounded-full animate-spin" />
            <span>正在加载今日推荐...</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl glass-soft p-4 animate-pulse"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className="flex items-center gap-2 mb-2.5">
                  <div className="h-5 w-20 rounded-md bg-[var(--surface-dark-soft)]" />
                  <div className="h-5 w-8 rounded-md bg-[var(--surface-dark-soft)]" />
                </div>
                <div className="space-y-2">
                  <div className="h-4 bg-[var(--surface-dark-soft)] rounded w-full" />
                  <div className="h-4 bg-[var(--surface-dark-soft)] rounded w-4/5" />
                </div>
                <div className="mt-3 space-y-1.5">
                  <div className="h-3 bg-[var(--surface-dark-soft)] rounded w-full opacity-60" />
                  <div className="h-3 bg-[var(--surface-dark-soft)] rounded w-3/4 opacity-60" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && top.length === 0 && (
        <div className="rounded-xl glass-soft p-8 text-center">
          <p className="text-sm text-[var(--body)]">今天还没有推荐，正在准备中…</p>
          <Link
            href="/papers"
            className="inline-flex mt-3 px-3 py-1.5 rounded text-xs text-[var(--accent-periwinkle)] hover:text-[var(--ink)]"
          >
            进入论文页手动加载 →
          </Link>
        </div>
      )}

      {!loading && top.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {top.map((p) => {
            const domain = getDomainStyle(p.matched_domain);
            const score = p.scores.recommendation;
            const scoreColor =
              score >= 8
                ? "text-[var(--accent-green)]"
                : score >= 6
                  ? "text-[var(--accent-orange)]"
                  : "text-[var(--accent-red)]";
            const isAnalyzed = analyzedIds.has(p.arxiv_id);
            const isBookmarked = bookmarkedIds.has(p.arxiv_id);
            return (
              <Link
                key={p.arxiv_id}
                href="/papers"
                onClick={() => {
                  try { sessionStorage.setItem("pendingArxivId", p.arxiv_id); } catch {}
                }}
                className="group block rounded-xl glass-soft p-4 hover:scale-[1.02] hover:border-[var(--accent-orange)]/50 hover:shadow-md transition-all duration-200 border border-transparent"
              >
                <div className="flex items-center gap-2 mb-2.5 flex-wrap">
                  <span className={`text-[10px] font-mono-label px-2 py-0.5 rounded-md ${domain.bg} ${domain.text}`}>
                    {p.matched_domain}
                  </span>
                  <span className={`text-sm font-bold ${scoreColor}`}>{score.toFixed(1)}</span>
                  {isAnalyzed && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono-label bg-[var(--accent-blue)]/20 text-[var(--accent-blue)]">
                      <BookOpenCheck size={9} />
                    </span>
                  )}
                  {isBookmarked && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono-label bg-[var(--accent-orange)]/20 text-[var(--accent-orange)]">
                      <Bookmark size={9} fill="currentColor" />
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-[var(--ink)] group-hover:text-[var(--accent-orange)] transition-colors line-clamp-3 leading-snug">
                  {p.title}
                </h3>
                {p.summary && (
                  <p className="text-sm text-[var(--body)]/80 mt-2.5 line-clamp-2 leading-relaxed">
                    {p.summary}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
