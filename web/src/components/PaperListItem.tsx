"use client";

import type { Paper } from "@/lib/types";
import { getDomainStyle } from "@/lib/icons";
import { Heart, Minus, ThumbsDown, BookOpenCheck, Bookmark } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { usePapersContext } from "@/components/PapersContext";

const FEEDBACK_ICONS: Record<string, { icon: LucideIcon; color: string }> = {
  like: { icon: Heart, color: "text-rose-400" },
  neutral: { icon: Minus, color: "text-amber-400" },
  dislike: { icon: ThumbsDown, color: "text-zinc-400" },
};

interface PaperListItemProps {
  paper: Paper;
  isSelected: boolean;
  onClick: () => void;
}

export default function PaperListItem({
  paper,
  isSelected,
  onClick,
}: PaperListItemProps) {
  const domainStyle = getDomainStyle(paper.matched_domain);
  const feedbackIcon = paper.feedback ? FEEDBACK_ICONS[paper.feedback] : null;
  const { analyzedIds, bookmarkedIds } = usePapersContext();
  const isAnalyzed = analyzedIds.has(paper.arxiv_id);
  const isBookmarked = bookmarkedIds.has(paper.arxiv_id);

  const scoreValue = paper.scores.recommendation;
  const scoreDisplay = scoreValue >= 8 ? "A" : scoreValue >= 6 ? "B" : "C";
  const scoreBg =
    scoreValue >= 8
      ? "bg-[var(--accent-green)]/15 text-[var(--accent-green)]"
      : scoreValue >= 6
        ? "bg-[var(--accent-orange)]/15 text-[var(--accent-orange)]"
        : "bg-[var(--accent-red)]/15 text-[var(--accent-red)]";

  const accentRing = isBookmarked
    ? "ring-1 ring-inset ring-[var(--accent-orange)]/30"
    : isAnalyzed
      ? "ring-1 ring-inset ring-[var(--accent-blue)]/25"
      : "";

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-3 transition-colors border-b border-[var(--surface-dark-soft)]/50 ${accentRing} ${
        isSelected
          ? "bg-[var(--surface-dark-soft)]"
          : "bg-transparent hover:bg-[var(--surface-dark-soft)]/40"
      }`}
    >
      {/* Top row: title + score */}
      <div className="flex items-start gap-3">
        <h3
          className={`flex-1 text-sm font-medium leading-snug line-clamp-2 ${
            isSelected ? "text-[var(--ink)]" : "text-[var(--ink)]/85"
          }`}
        >
          {paper.title}
        </h3>
        <div className="flex-shrink-0 flex items-center gap-1.5 pt-0.5">
          {feedbackIcon && (
            <span className={feedbackIcon.color}>
              <feedbackIcon.icon size={12} />
            </span>
          )}
          <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono-label font-medium ${scoreBg}`}>
            {scoreDisplay}{scoreValue.toFixed(0)}
          </span>
        </div>
      </div>

      {/* Meta row: domain + authors */}
      <div className="flex items-center gap-2 mt-1.5">
        <span
          className={`text-[10px] font-mono-label px-1.5 py-0.5 rounded ${domainStyle.bg} ${domainStyle.text}`}
        >
          {paper.matched_domain}
        </span>
        <span className="text-[11px] text-[var(--body)] truncate">
          {paper.authors.slice(0, 2).join(", ")}
          {paper.authors.length > 2 ? " et al." : ""}
        </span>
      </div>

      {/* Status chips: analyzed / bookmarked */}
      {(isAnalyzed || isBookmarked) && (
        <div className="flex items-center gap-1.5 mt-1.5">
          {isAnalyzed && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono-label bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]">
              <BookOpenCheck size={10} />
              已分析
            </span>
          )}
          {isBookmarked && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono-label bg-[var(--accent-orange)]/18 text-[var(--accent-orange)]">
              <Bookmark size={10} fill="currentColor" />
              已收藏
            </span>
          )}
        </div>
      )}

      {/* Summary line */}
      {paper.summary && (
        <p className="text-[11px] text-[var(--body)]/70 mt-1.5 line-clamp-1 leading-relaxed">
          {paper.summary}
        </p>
      )}
    </button>
  );
}
