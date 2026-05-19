"use client";

import { useMemo, type ReactNode } from "react";
import type { Paper } from "@/lib/types";
import { useLanguage } from "@/components/LanguageContext";
import { useToast } from "@/components/Toast";
import { usePapersContext, type DeepAnalysisState } from "@/components/PapersContext";
import { getDomainStyle } from "@/lib/icons";
import { Download, ExternalLink, Check, Loader2, AlertCircle, BookOpen, Lightbulb, FlaskConical, BarChart3, AlertTriangle, Star, RefreshCw, Bookmark, BookmarkCheck, BookOpenCheck } from "lucide-react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import FeedbackButtons from "./FeedbackButtons";

interface PaperCardProps {
  paper: Paper;
  onFeedback: (rating: "like" | "neutral" | "dislike" | undefined) => void;
}

// Map h2 headings to icons for visual distinction
const SECTION_ICONS: Record<string, ReactNode> = {
  "核心信息": <BookOpen size={14} />,
  "摘要翻译": <BookOpen size={14} />,
  "研究背景": <BookOpen size={14} />,
  "方法概述": <Lightbulb size={14} />,
  "实验结果": <FlaskConical size={14} />,
  "深度分析": <BarChart3 size={14} />,
  "综合评价": <Star size={14} />,
  "core information": <BookOpen size={14} />,
  "abstract": <BookOpen size={14} />,
  "research background": <BookOpen size={14} />,
  "method overview": <Lightbulb size={14} />,
  "experimental results": <FlaskConical size={14} />,
  "in-depth analysis": <BarChart3 size={14} />,
  "assessment": <Star size={14} />,
};

// Map h2 headings to accent colors
const SECTION_COLORS: Record<string, string> = {
  "核心信息": "var(--accent-blue)",
  "摘要翻译": "var(--accent-blue)",
  "研究背景": "var(--accent-periwinkle)",
  "方法概述": "var(--accent-magenta)",
  "实验结果": "var(--accent-green)",
  "深度分析": "var(--accent-orange)",
  "综合评价": "var(--accent-blue)",
  "局限性": "var(--accent-red)",
  "core information": "var(--accent-blue)",
  "abstract": "var(--accent-blue)",
  "research background": "var(--accent-periwinkle)",
  "method overview": "var(--accent-magenta)",
  "experimental results": "var(--accent-green)",
  "in-depth analysis": "var(--accent-orange)",
  "assessment": "var(--accent-blue)",
  "limitations": "var(--accent-red)",
};

function getSectionStyle(text: string) {
  const lower = text.toLowerCase().replace(/[：:]/g, "").trim();
  let icon: ReactNode = null;
  let color = "var(--accent-blue)";
  for (const [key, ic] of Object.entries(SECTION_ICONS)) {
    if (lower.includes(key.toLowerCase())) { icon = ic; break; }
  }
  for (const [key, c] of Object.entries(SECTION_COLORS)) {
    if (lower.includes(key.toLowerCase())) { color = c; break; }
  }
  return { icon, color };
}

export default function PaperCard({ paper, onFeedback }: PaperCardProps) {
  const { t } = useLanguage();
  const toast = useToast();
  const { getAnalysisState, startAnalysis, bookmarkedIds, toggleBookmark, analyzedIds } = usePapersContext();

  const analysisState = getAnalysisState(paper.arxiv_id);
  const isInProgress = analysisState && analysisState.stage !== "done" && analysisState.stage !== "error";
  const isDone = analysisState?.stage === "done";
  const isError = analysisState?.stage === "error";
  const isBookmarked = bookmarkedIds.has(paper.arxiv_id);
  const isAnalyzed = analyzedIds.has(paper.arxiv_id);

  const handleDeepDive = () => {
    startAnalysis(paper);
  };

  const handleExport = async () => {
    try {
      const { exportPaperMarkdown } = await import("@/lib/api");
      const blob = await exportPaperMarkdown(paper.arxiv_id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${paper.arxiv_id}.md`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ type: "success", message: "Exported successfully" });
    } catch {
      toast({ type: "error", message: "Export failed" });
    }
  };

  const domainStyle = getDomainStyle(paper.matched_domain);
  const scoreValue = paper.scores.recommendation;

  const { mainContent, innovation } = useMemo(() => parseSummary(paper.summary), [paper.summary]);

  return (
    <div className="h-full flex flex-col px-5 pt-3 pb-0 lg:px-10 lg:pt-6 w-full max-w-3xl mx-auto">
      {/* Header bar */}
      <div className="flex items-center justify-between mb-3 flex-shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[10px] font-mono-label px-2 py-0.5 rounded ${domainStyle.bg} ${domainStyle.text}`}>
            {paper.matched_domain}
          </span>
          {paper.categories.slice(0, 2).map((cat) => (
            <span key={cat} className="text-[10px] font-mono-label text-[var(--body)]">{cat}</span>
          ))}
          <span className="text-[10px] text-[var(--body)]/50">|</span>
          <span className={`text-[11px] font-semibold ${scoreValue >= 8 ? "text-[var(--accent-green)]" : scoreValue >= 6 ? "text-[var(--accent-orange)]" : "text-[var(--accent-red)]"}`}>
            {scoreValue.toFixed(1)}
          </span>
          {isAnalyzed && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono-label bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]">
              <BookOpenCheck size={11} />
              已深入了解
            </span>
          )}
          {isBookmarked && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono-label bg-[var(--accent-orange)]/18 text-[var(--accent-orange)]">
              <Bookmark size={11} fill="currentColor" />
              已收藏
            </span>
          )}
        </div>
        <div className="flex items-center gap-0.5">
          {isDone && (
            <button
              onClick={async () => {
                try {
                  const bookmarked = await toggleBookmark(paper.arxiv_id, paper.title);
                  toast({ type: "success", message: bookmarked ? "已收藏" : "已取消收藏" });
                } catch {
                  toast({ type: "error", message: "收藏失败" });
                }
              }}
              className={`p-1.5 rounded transition-colors ${isBookmarked ? "text-[var(--accent-blue)]" : "text-[var(--body)] hover:text-[var(--ink)]"}`}
              title={isBookmarked ? "取消收藏" : "收藏"}
            >
              {isBookmarked ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
            </button>
          )}
          <button onClick={() => window.open(paper.arxiv_url || paper.pdf_url, "_blank")} className="p-1.5 rounded text-[var(--body)] hover:text-[var(--ink)] transition-colors" title="Open paper">
            <ExternalLink size={14} />
          </button>
          <button onClick={handleExport} className="p-1.5 rounded text-[var(--body)] hover:text-[var(--ink)] transition-colors" title="Export">
            <Download size={14} />
          </button>
        </div>
      </div>

      {/* Title */}
      <h1 className="text-lg lg:text-xl font-semibold text-[var(--ink)] leading-snug mb-1 flex-shrink-0">
        {paper.title}
      </h1>

      {/* Authors */}
      <p className="text-xs text-[var(--body)] mb-4 flex-shrink-0">
        {paper.authors.slice(0, 3).join(", ")}
        {paper.authors.length > 3 ? " et al." : ""}
        <span className="mx-1.5 text-[var(--body)]/40">&middot;</span>
        {paper.published_date.slice(0, 10)}
      </p>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto min-h-0 pr-1">
        {/* === PREVIEW MODE === */}
        {!isInProgress && !isDone && !isError && (
          <>
            {mainContent && (
              <div className="rounded-xl bg-[var(--accent-blue)]/12 border border-[var(--accent-blue)]/25 px-5 py-4 mb-4">
                <div className="text-xs font-mono-label font-semibold text-[var(--accent-blue)] mb-2 tracking-wider">主要内容</div>
                <p className="text-base text-[var(--ink)]/95 leading-relaxed font-medium">{mainContent}</p>
              </div>
            )}
            {innovation && (
              <div className="rounded-xl bg-[var(--accent-green)]/12 border border-[var(--accent-green)]/25 px-5 py-4 mb-4">
                <div className="text-xs font-mono-label font-semibold text-[var(--accent-green)] mb-2 tracking-wider">创新点</div>
                <p className="text-base text-[var(--ink)]/95 leading-relaxed font-medium">{innovation}</p>
              </div>
            )}
            {!mainContent && !innovation && paper.summary && (
              <div className="text-sm leading-relaxed text-[var(--ink)]/80 whitespace-pre-line mb-3">
                {paper.summary}
              </div>
            )}

            <button
              onClick={handleDeepDive}
              className="w-full py-2.5 rounded-lg border border-[var(--surface-dark-soft)] text-sm text-[var(--body)] hover:text-[var(--ink)] hover:border-[var(--ink)]/20 transition-colors"
            >
              {t("paper.deepDive")}
            </button>
          </>
        )}

        {/* === PROGRESS MODE === */}
        {isInProgress && (
          <div className="py-8">
            <AnalysisProgress state={analysisState!} />
          </div>
        )}

        {/* === ERROR MODE === */}
        {isError && (
          <div className="py-8 flex flex-col items-center gap-3">
            <AlertCircle size={20} className="text-[var(--accent-red)]" />
            <p className="text-sm text-[var(--accent-red)]">{analysisState!.error}</p>
            <button
              onClick={() => startAnalysis(paper)}
              className="px-4 py-2 rounded-lg bg-[var(--surface-dark-soft)] text-sm text-[var(--body)] hover:text-[var(--ink)] transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* === ANALYSIS MODE === */}
        {isDone && analysisState?.markdown && (
          <>
            <div className="paper-analysis pb-4">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                {convertObsidianImages(stripFrontmatter(analysisState.markdown), paper.arxiv_id)}
              </ReactMarkdown>
            </div>
            <button
              onClick={() => startAnalysis(paper, true)}
              className="w-full py-2 rounded-lg border border-[var(--surface-dark-soft)] text-xs text-[var(--body)] hover:text-[var(--ink)] hover:border-[var(--ink)]/20 transition-colors flex items-center justify-center gap-1.5 mb-3"
            >
              <RefreshCw size={12} />
              重新分析（提取论文图片）
            </button>
          </>
        )}
      </div>

      {/* Feedback */}
      <div className="flex-shrink-0">
        <FeedbackButtons
          currentFeedback={paper.feedback}
          onFeedback={onFeedback}
          onViewPaper={() => window.open(paper.arxiv_url || paper.pdf_url, "_blank")}
        />
      </div>
    </div>
  );
}

// --- Custom markdown components ---

const markdownComponents: Components = {
  h2: ({ children }) => {
    const text = String(children);
    const { icon, color } = getSectionStyle(text);
    return (
      <h2 style={{ borderLeftColor: color }}>
        {icon && <span className="inline-flex mr-2 opacity-70 align-middle" style={{ color }}>{icon}</span>}
        <span className="align-middle">{children}</span>
      </h2>
    );
  },

  strong: ({ children }) => {
    const text = String(children);
    // Score pattern like "8.5/10" or "X/10"
    if (/^\d+\.?\d*\/10$/.test(text) || /^\d+\/10$/.test(text)) {
      const score = parseFloat(text);
      const cls = score >= 8 ? "is-high" : score >= 6 ? "is-mid" : "is-low";
      return <span className={`paper-score-badge ${cls}`}>{children}</span>;
    }
    // "总体评分" line — highlight the whole thing
    if (text.includes("/10") && text.includes("-")) {
      const score = parseFloat(text);
      const cls = score >= 8 ? "is-high" : score >= 6 ? "is-mid" : "is-low";
      return <span className={`paper-score-badge ${cls}`}>{children}</span>;
    }
    // Technical terms in method section — accent color
    return <strong className="text-[var(--accent-blue)]">{children}</strong>;
  },

  blockquote: ({ children }) => (
    <blockquote className="paper-highlight-block is-key">{children}</blockquote>
  ),

  table: ({ children }) => (
    <div className="overflow-x-auto rounded-lg">
      <table>{children}</table>
    </div>
  ),

  // Lists with better formatting
  li: ({ children }) => (
    <li>{children}</li>
  ),
};

// --- Progress component ---

const STAGES = [
  { key: "checking_cache", labelZh: "检查缓存", estimatedSec: 2 },
  { key: "generating", labelZh: "生成分析", estimatedSec: 30 },
  { key: "extracting_images", labelZh: "提取图片", estimatedSec: 20 },
] as const;

function AnalysisProgress({ state }: { state: DeepAnalysisState }) {
  const currentIdx = STAGES.findIndex((s) => s.key === state.stage);
  const elapsed = (Date.now() - state.startTime) / 1000;

  const remainingSec = STAGES.reduce((acc, s, i) => {
    if (i > currentIdx) return acc + s.estimatedSec;
    if (i === currentIdx) return acc + Math.max(0, s.estimatedSec - elapsed * (i === 0 ? 1 : 0.5));
    return acc;
  }, 0);

  const stageLabel = currentIdx >= 0 ? STAGES[currentIdx].labelZh : "处理中...";
  const timeHint = remainingSec > 60
    ? `约 ${Math.ceil(remainingSec / 60)} 分钟`
    : `约 ${Math.ceil(remainingSec)} 秒`;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex items-center gap-0 w-full max-w-xs">
        {STAGES.map((stage, i) => {
          const isCompleted = i < currentIdx || state.stage === "done";
          const isCurrent = i === currentIdx;
          return (
            <div key={stage.key} className="flex-1 flex items-center">
              <div className="flex flex-col items-center flex-1">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-medium transition-all duration-300 ${
                  isCompleted
                    ? "bg-[var(--accent-green)] text-white"
                    : isCurrent
                      ? "bg-[var(--accent-blue)] text-white progress-pulse"
                      : "bg-[var(--surface-dark-soft)] text-[var(--body)]"
                }`}>
                  {isCompleted ? <Check size={10} strokeWidth={3} /> : i + 1}
                </div>
                <span className={`text-[10px] mt-1.5 text-center transition-colors ${
                  isCompleted ? "text-[var(--accent-green)]" : isCurrent ? "text-[var(--accent-blue)]" : "text-[var(--body)]"
                }`}>
                  {stage.labelZh}
                </span>
              </div>
              {i < STAGES.length - 1 && (
                <div className={`h-px flex-1 mx-1 mt-[-12px] transition-colors ${
                  i < currentIdx ? "bg-[var(--accent-green)]" : "bg-[var(--surface-dark-soft)]"
                }`} />
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-2">
        <Loader2 size={18} className="text-[var(--accent-blue)] animate-spin" />
        <p className="text-xs text-[var(--body)]">{stageLabel}</p>
        <p className="text-[10px] text-[var(--body)]/60">预计还需 {timeHint}</p>
      </div>
    </div>
  );
}

// --- Utility functions ---

function stripFrontmatter(md: string): string {
  if (!md.startsWith("---")) return md;
  const end = md.indexOf("---", 3);
  if (end < 0) return md;
  return md.slice(end + 3).trim();
}

function convertObsidianImages(md: string, arxivId: string): string {
  const encodedId = encodeURIComponent(arxivId);
  // Convert ![[filename.png|600]] → ![filename](/api/images/encodedId/filename.png)
  return md.replace(/!\[\[([^\]|]+)(?:\|(\d+))?\]\]/g, (_match, filename: string, _width?: string) => {
    const caption = filename.replace(/\.[^.]+$/, "");
    return `![${caption}](/api/images/${encodedId}/${encodeURIComponent(filename)})`;
  });
}

function parseSummary(summary: string): { mainContent: string; innovation: string } {
  if (!summary) return { mainContent: "", innovation: "" };

  const zhMainMatch = summary.match(/(?:📌\s*)?主要内容[：:]\s*([\s\S]+?)(?=(?:💡\s*)?创新|创新点|$)/);
  const zhInnoMatch = summary.match(/(?:💡\s*)?创新点?[：:]\s*([\s\S]+?)$/);

  const enMainMatch = summary.match(/Main content[：:]\s*([\s\S]+?)(?=\n.*Innovation|$)/i);
  const enInnoMatch = summary.match(/Innovation[s]?[：:]\s*([\s\S]+?)$/i);

  const mainContent = (zhMainMatch?.[1] || enMainMatch?.[1] || "").trim();
  const innovation = (zhInnoMatch?.[1] || enInnoMatch?.[1] || "").trim();

  return { mainContent, innovation };
}
