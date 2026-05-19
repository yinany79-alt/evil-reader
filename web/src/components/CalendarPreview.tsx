"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpenCheck, Bookmark, Calendar as CalendarIcon, ChevronDown } from "lucide-react";
import type { HistoryDay } from "@/lib/types";
import { getDomainStyle } from "@/lib/icons";

interface CalendarPreviewProps {
  days: HistoryDay[];
}

export default function CalendarPreview({ days }: CalendarPreviewProps) {
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const sorted = useMemo(() => days.slice().sort((a, b) => b.date.localeCompare(a.date)), [days]);

  return (
    <div className="glass rounded-2xl p-4 lg:p-5">
      <div className="flex items-center gap-2 mb-4">
        <CalendarIcon size={16} className="text-[var(--accent-periwinkle)]" />
        <span className="font-mono-label text-[11px] tracking-wider text-[var(--body)]">RECENT HISTORY</span>
      </div>

      <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1.5">
        {sorted.map((day) => {
          const isExpanded = expandedId === day.date;
          const isToday = day.date === todayStr;
          const hasActiveContent = day.analyzedCount > 0 || day.bookmarkedCount > 0;

          const bgClass = hasActiveContent
            ? "bg-[var(--surface-dark)]/75"
            : "bg-[var(--canvas-dark)]/60";

          return (
            <div key={day.date} className="rounded-xl overflow-hidden transition-all">
              <button
                onClick={() => setExpandedId((e) => (e === day.date ? null : day.date))}
                className={`w-full text-left px-4 py-3.5 transition-all border ${
                  isToday ? "border-[var(--accent-orange)]/60" : "border-[var(--surface-dark-soft)]/60"
                } ${bgClass} hover:bg-[var(--surface-hover)]/70`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className={`font-mono-label text-sm font-semibold ${
                      isToday ? "text-[var(--accent-orange)]" : "text-[var(--ink)]"
                    }`}>
                      {day.date}
                    </span>
                    <span className="text-lg font-bold text-[var(--accent-periwinkle)]">
                      {day.count}
                    </span>
                    <span className="text-sm text-[var(--body)]">篇</span>
                    {day.analyzedCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono-label bg-[var(--accent-blue)]/25 text-[var(--accent-blue)]">
                        <BookOpenCheck size={11} />
                        {day.analyzedCount}
                      </span>
                    )}
                    {day.bookmarkedCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono-label bg-[var(--accent-orange)]/25 text-[var(--accent-orange)]">
                        <Bookmark size={11} fill="currentColor" />
                        {day.bookmarkedCount}
                      </span>
                    )}
                  </div>
                  <ChevronDown size={16} className={`text-[var(--body)] transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                </div>

                {day.titles.length > 0 && (
                  <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                    {Array.from(
                      new Set(day.titles.slice(0, 3).map((t) => t.domain))
                    ).slice(0, 2).map((d) => {
                      const style = getDomainStyle(d);
                      return (
                        <span
                          key={d}
                          className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${style.bg} ${style.text}`}
                        >
                          {d}
                        </span>
                      );
                    })}
                  </div>
                )}

                <p className="text-sm text-[var(--ink)]/90 line-clamp-1 mt-2 leading-snug">
                  {day.titles[0]?.title ?? "无标题"}
                </p>
              </button>

              {isExpanded && day.titles.length > 0 && (
                <div className="px-3 pb-3 space-y-2">
                  {day.titles.map((t) => {
                    const domain = getDomainStyle(t.domain);
                    return (
                      <Link
                        key={t.arxivId}
                        href="/papers"
                        onClick={() => {
                          try { sessionStorage.setItem("pendingArxivId", t.arxivId); } catch {}
                        }}
                        className="block rounded-lg p-3.5 border border-[var(--surface-dark-soft)] bg-[var(--surface-dark)]/70 hover:bg-[var(--surface-hover)]/80 hover:border-[var(--accent-periwinkle)]/60 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
                      >
                        <div className="flex items-start gap-2 mb-1.5">
                          <span className="flex items-center gap-1.5 flex-shrink-0 pt-[2px]">
                            {t.analyzed && (
                              <BookOpenCheck size={12} className="text-[var(--accent-blue)]" />
                            )}
                            {t.bookmarked && (
                              <Bookmark size={12} fill="currentColor" className="text-[var(--accent-orange)]" />
                            )}
                            <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${domain.bg} ${domain.text}`}>
                              {t.domain}
                            </span>
                          </span>
                        </div>
                        <p className="text-sm text-[var(--ink)] leading-snug font-medium line-clamp-2 mb-1">
                          {t.title}
                        </p>
                        {t.summary && (
                          <p className="text-xs text-[var(--body)]/80 leading-relaxed whitespace-pre-wrap">
                            {t.summary}
                          </p>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
