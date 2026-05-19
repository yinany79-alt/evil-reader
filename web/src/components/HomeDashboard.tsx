"use client";

import { useEffect, useState } from "react";
import type { HistoryDay, Paper } from "@/lib/types";
import { fetchHistory, fetchPapers, fetchStatus } from "@/lib/api";
import TodayHighlights from "./TodayHighlights";
import CalendarPreview from "./CalendarPreview";

export default function HomeDashboard() {
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [papers, setPapers] = useState<Paper[]>([]);
  const [history, setHistory] = useState<HistoryDay[]>([]);
  const [analyzedIds, setAnalyzedIds] = useState<Set<string>>(new Set());
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [loadingPapers, setLoadingPapers] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingPapers(true);
    setError(null);
    fetchPapers(today)
      .then((data) => {
        if (cancelled) return;
        setPapers(data.papers);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoadingPapers(false);
      });

    fetchHistory(60)
      .then((data) => {
        if (cancelled) return;
        setHistory(data.days);
      })
      .catch(() => {});

    fetchStatus()
      .then((data) => {
        if (cancelled) return;
        setAnalyzedIds(new Set(data.analyzedIds));
        setBookmarkedIds(new Set(data.bookmarkedIds));
      })
      .catch(() => {});

    return () => { cancelled = true; };
  }, [today]);

  return (
    <div className="h-full overflow-y-auto">
      {loadingPapers && (
        <div className="h-1 bg-[var(--canvas-dark)]">
          <div
            className="h-full bg-gradient-to-r from-[var(--accent-orange)] via-[var(--accent-magenta)] to-[var(--accent-periwinkle)] animate-progress"
          />
        </div>
      )}
      <div className="mx-auto max-w-6xl px-4 lg:px-8 py-6 lg:py-10 space-y-6">
        <header>
          <h1 className="text-2xl lg:text-3xl font-display font-semibold text-[var(--ink)]">
            evil-read-arxiv
          </h1>
          <p className="text-sm text-[var(--body)] mt-1">每日 arXiv 推荐 · 偏好学习 · 深度分析</p>
        </header>

        {error && (
          <div className="glass rounded-xl p-4 text-sm text-[var(--accent-red)]">
            加载今日推荐失败：{error}
          </div>
        )}

        <TodayHighlights
          papers={papers}
          date={today}
          loading={loadingPapers}
          analyzedIds={analyzedIds}
          bookmarkedIds={bookmarkedIds}
        />

        <CalendarPreview days={history} />
      </div>
    </div>
  );
}
