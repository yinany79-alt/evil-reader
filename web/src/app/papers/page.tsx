"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePapersContext } from "@/components/PapersContext";
import { useLanguage } from "@/components/LanguageContext";
import { submitFeedback, updatePreferences, exportDailyDigest } from "@/lib/api";
import PaperCard from "@/components/PaperCard";
import PaperListItem from "@/components/PaperListItem";
import SwipeContainer from "@/components/SwipeContainer";
import ProgressBar from "@/components/ProgressBar";
import DomainTagCloud from "@/components/DomainTagCloud";
import { useToast } from "@/components/Toast";
import {
  Calendar,
  Inbox,
  Check,
  Download,
  Search,
  Sparkles,
} from "lucide-react";

const DATE_RANGES = [
  { value: "", labelKey: "papers.today" },
  { value: "week", labelKey: "papers.thisWeek" },
  { value: "month", labelKey: "papers.thisMonth" },
];

function DateRangeSelector({
  value,
  onChange,
  t,
}: {
  value: string;
  onChange: (v: string) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  return (
    <div className="flex gap-1 bg-[var(--canvas-dark)] rounded-lg p-0.5">
      {DATE_RANGES.map((r) => (
        <button
          key={r.value}
          onClick={() => onChange(r.value)}
          className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
            value === r.value
              ? "bg-[var(--surface-dark)] text-[var(--ink)] shadow-sm"
              : "text-[var(--body)] hover:text-[var(--ink)]"
          }`}
        >
          {t(r.labelKey)}
        </button>
      ))}
    </div>
  );
}

export default function PapersPage() {
  const [activeDomain, setActiveDomain] = useState<string | null>(null);

  const {
    papers,
    setPapers,
    currentIndex,
    setCurrentIndex,
    date,
    dateRange,
    setDateRange,
    loading,
    error,
    feedbackCount,
    setFeedbackCount,
    updatingPrefs,
    setUpdatingPrefs,
    focusInput,
    setFocusInput,
    activeFocus,
    filtering,
    handleSearch,
    handleFilter,
    handleClear,
  } = usePapersContext();
  const { t } = useLanguage();
  const toast = useToast();

  // Domain filter: derive filtered list on the fly
  const displayedPapers = useMemo(() => {
    if (!activeDomain) return papers;
    return papers.filter((p) => p.matched_domain === activeDomain);
  }, [papers, activeDomain]);

  // Adjust currentIndex to stay within filtered view
  useEffect(() => {
    if (displayedPapers.length > 0 && currentIndex >= displayedPapers.length) {
      setCurrentIndex(Math.max(0, displayedPapers.length - 1));
    }
  }, [displayedPapers.length, currentIndex, setCurrentIndex]);

  // Honor a pending arxivId stashed by the dashboard / calendar
  useEffect(() => {
    if (papers.length === 0) return;
    let pending: string | null = null;
    try { pending = sessionStorage.getItem("pendingArxivId"); } catch {}
    if (!pending) return;
    const idx = papers.findIndex((p) => p.arxiv_id === pending);
    if (idx >= 0) {
      setCurrentIndex(idx);
    }
    try { sessionStorage.removeItem("pendingArxivId"); } catch {}
  }, [papers, setCurrentIndex]);

  const handleFeedback = useCallback(
    async (rating: "like" | "neutral" | "dislike" | undefined) => {
      const paper = displayedPapers[currentIndex];
      if (!paper) return;

      const arxivId = paper.arxiv_id;

      if (rating === undefined) {
        setPapers((prev) =>
          prev.map((p) => (p.arxiv_id === arxivId ? { ...p, feedback: undefined } : p))
        );
        setFeedbackCount((c) => Math.max(0, c - 1));
        return;
      }

      setPapers((prev) =>
        prev.map((p) => (p.arxiv_id === arxivId ? { ...p, feedback: rating } : p))
      );
      setFeedbackCount((c) => c + (paper.feedback ? 0 : 1));

      try {
        const result = await submitFeedback(paper, rating, date);

        setTimeout(() => {
          if (currentIndex < displayedPapers.length - 1) {
            setCurrentIndex((i) => i + 1);
          }
        }, 500);

        if (result.should_update_preferences && !updatingPrefs) {
          setUpdatingPrefs(true);
          updatePreferences()
            .catch(console.error)
            .finally(() => setUpdatingPrefs(false));
        }
      } catch (err) {
        console.error("Feedback failed:", err);
        setPapers((prev) =>
          prev.map((p) => (p.arxiv_id === arxivId ? { ...p, feedback: paper.feedback } : p))
        );
      }
    },
    [
      displayedPapers,
      currentIndex,
      date,
      updatingPrefs,
      setPapers,
      setFeedbackCount,
      setCurrentIndex,
      setUpdatingPrefs,
    ]
  );

  const handleSwipe = useCallback(
    (direction: "up" | "down") => {
      if (direction === "up" && currentIndex < papers.length - 1) {
        setCurrentIndex((i) => i + 1);
      } else if (direction === "down" && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    },
    [currentIndex, papers.length, setCurrentIndex]
  );

  const handleDailyExport = async () => {
    try {
      const blob = await exportDailyDigest(date);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `daily_digest_${date}.md`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ type: "success", message: "Daily digest exported" });
    } catch {
      toast({ type: "error", message: "Export failed" });
    }
  };

  const hasPapers = !loading && !error && displayedPapers.length > 0;

  // --- Empty / Loading state ---
  const renderEmptyState = () => (
    <div className="h-full flex flex-col items-center justify-center px-6">
      <div className="w-16 h-16 rounded-2xl bg-[var(--surface-dark-soft)] flex items-center justify-center mb-4">
        {loading ? (
          <div className="w-6 h-6 border-2 border-[var(--accent-blue)] border-t-transparent rounded-full animate-spin" />
        ) : (
          <Inbox size={28} className="text-[var(--body)]" />
        )}
      </div>
      <p className="text-sm text-[var(--body)] text-center mb-4">
        {loading
          ? activeFocus
            ? t("papers.searchingFocus", { focus: activeFocus })
            : t("papers.loadingDate", { date })
          : activeFocus
            ? t("papers.noResultsFocus", { focus: activeFocus })
            : t("papers.noResultsDate", { date })}
      </p>
      {!loading && (
        <button
          onClick={() =>
            activeFocus ? handleSearch(activeFocus) : undefined
          }
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--surface-dark-soft)] text-sm text-[var(--body)] hover:text-[var(--ink)] hover:bg-[var(--surface-dark)] transition-colors"
        >
          <Sparkles size={14} />
          {t("papers.retry")}
        </button>
      )}
      {error && (
        <p className="text-xs text-[var(--accent-red)] mt-3">{error}</p>
      )}
    </div>
  );

  // --- Mobile layout ---
  const renderMobile = () => (
    <>
      <div className="flex-shrink-0 px-4 py-3 space-y-2 border-b border-[var(--surface-dark-soft)] bg-[var(--canvas-dark)]">
        <div className="flex items-center justify-between">
          <DateRangeSelector value={dateRange} onChange={setDateRange} t={t} />
          {feedbackCount > 0 && (
            <span className="flex items-center gap-1 text-xs text-[var(--accent-green)]">
              <Check size={12} />
              {feedbackCount}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={focusInput}
            onChange={(e) => setFocusInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && focusInput.trim()) handleSearch(focusInput);
            }}
            placeholder={t("papers.searchPlaceholderCompact")}
            className="flex-1 px-3 py-2 rounded-lg bg-[var(--surface-dark-soft)] border border-transparent text-sm text-[var(--ink)] placeholder-[var(--body)] focus:outline-none focus:border-[var(--accent-blue)]/50 transition-colors"
          />
        </div>
        {focusInput.trim() && (
          <div className="flex gap-2">
            <button
              onClick={() => handleFilter(focusInput)}
              disabled={filtering || papers.length === 0}
              className="flex-1 rounded-lg text-xs border border-[var(--accent-blue)]/40 text-[var(--accent-blue)] disabled:opacity-50 px-3 py-1.5 hover:bg-[var(--accent-blue)]/10 transition-colors"
            >
              {filtering ? t("papers.filtering") : t("papers.filter")}
            </button>
            <button
              onClick={() => handleSearch(focusInput)}
              disabled={loading}
              className="flex-1 rounded-lg text-xs bg-[var(--ink)] text-[var(--canvas-dark)] disabled:opacity-50 px-3 py-1.5"
            >
              {loading ? t("papers.searching") : t("papers.search")}
            </button>
          </div>
        )}
        {activeFocus && (
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[var(--accent-blue)]/15 text-[var(--accent-blue)] text-xs">
              {activeFocus}
            </span>
            <button
              onClick={handleClear}
              className="text-xs text-[var(--body)] hover:text-[var(--accent-red)]"
            >
              {t("papers.clear")}
            </button>
          </div>
        )}
      </div>
      {hasPapers ? (
        <>
          <ProgressBar
            current={currentIndex}
            total={displayedPapers.length}
            date={date}
            feedbackCount={feedbackCount}
          />
          {updatingPrefs && (
            <div className="px-4 py-1 text-[10px] text-center text-[var(--accent-green)] bg-[var(--accent-green)]/10 font-mono-label">
              {t("papers.updatingPrefsFromFeedback")}
            </div>
          )}
          <div className="flex-1 min-h-0">
            <SwipeContainer
              currentIndex={currentIndex}
              totalItems={displayedPapers.length}
              onSwipe={handleSwipe}
            >
              <PaperCard
                key={displayedPapers[currentIndex].arxiv_id}
                paper={displayedPapers[currentIndex]}
                onFeedback={handleFeedback}
              />
            </SwipeContainer>
          </div>
        </>
      ) : (
        renderEmptyState()
      )}
    </>
  );

  // --- Desktop layout ---
  const renderDesktop = () => (
    <div className="h-full flex">
      {/* Left panel */}
      <div className="w-[320px] xl:w-[360px] flex-shrink-0 border-r border-[var(--surface-dark-soft)] flex flex-col bg-[var(--canvas-dark)]">
        {/* Header area */}
        <div className="flex-shrink-0 p-4 space-y-3 border-b border-[var(--surface-dark-soft)]">
          {/* Date + stats row */}
          <div className="flex items-center justify-between">
            <DateRangeSelector value={dateRange} onChange={setDateRange} t={t} />
            <div className="flex items-center gap-2">
              {hasPapers && (
                <span className="text-xs text-[var(--body)]">
                  <span className="text-[var(--ink)] font-medium">{papers.length}</span> papers
                </span>
              )}
              {feedbackCount > 0 && (
                <span className="flex items-center gap-0.5 text-xs text-[var(--accent-green)]">
                  <Check size={11} />
                  {feedbackCount}
                </span>
              )}
            </div>
          </div>

          {/* Search */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--body)]" />
              <input
                type="text"
                value={focusInput}
                onChange={(e) => setFocusInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && focusInput.trim()) handleSearch(focusInput);
                }}
                placeholder={t("papers.searchPlaceholderCompact")}
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-[var(--surface-dark-soft)] border border-transparent text-sm text-[var(--ink)] placeholder-[var(--body)] focus:outline-none focus:border-[var(--accent-blue)]/50 transition-colors"
              />
            </div>
          </div>
          {focusInput.trim() && (
            <div className="flex gap-2">
              <button
                onClick={() => handleFilter(focusInput)}
                disabled={filtering || papers.length === 0}
                className="flex-1 rounded-lg text-xs border border-[var(--accent-blue)]/40 text-[var(--accent-blue)] disabled:opacity-50 px-3 py-1.5 hover:bg-[var(--accent-blue)]/10 transition-colors"
              >
                {filtering ? t("papers.filtering") : t("papers.filter")}
              </button>
              <button
                onClick={() => handleSearch(focusInput)}
                disabled={loading}
                className="flex-1 rounded-lg text-xs bg-[var(--ink)] text-[var(--canvas-dark)] disabled:opacity-50 px-3 py-1.5"
              >
                {loading ? t("papers.searching") : t("papers.searchAgain")}
              </button>
            </div>
          )}
          {activeFocus && (
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[var(--accent-blue)]/15 text-[var(--accent-blue)] text-xs">
                {activeFocus}
              </span>
              <button
                onClick={handleClear}
                className="text-xs text-[var(--body)] hover:text-[var(--accent-red)]"
              >
                {t("papers.clear")}
              </button>
            </div>
          )}

          {/* Domain tag cloud */}
          {hasPapers && (
            <DomainTagCloud
              papers={papers}
              activeDomain={activeDomain}
              onSelectDomain={setActiveDomain}
            />
          )}

          {/* Progress bar + export */}
          {hasPapers && (
            <div className="flex items-center gap-3">
              <div className="flex-1 h-1 bg-[var(--surface-dark-soft)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--accent-blue)] rounded-full transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / displayedPapers.length) * 100}%` }}
                />
              </div>
              <span className="text-[10px] font-mono-label text-[var(--body)]">
                {currentIndex + 1}/{displayedPapers.length}
              </span>
              <button
                onClick={handleDailyExport}
                className="p-1 text-[var(--body)] hover:text-[var(--ink)] transition-colors"
                title="Export daily digest"
              >
                <Download size={13} />
              </button>
            </div>
          )}
          {updatingPrefs && (
            <div className="text-[11px] text-center text-[var(--accent-green)] font-mono-label">
              {t("papers.updatingPrefs")}
            </div>
          )}
        </div>

        {/* Paper list */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-4 w-3/4 bg-[var(--surface-dark-soft)] rounded mb-2" />
                  <div className="h-3 w-1/2 bg-[var(--surface-dark-soft)] rounded mb-1" />
                  <div className="h-3 w-full bg-[var(--surface-dark-soft)]/50 rounded" />
                </div>
              ))}
            </div>
          ) : hasPapers ? (
            displayedPapers.map((paper, index) => (
              <PaperListItem
                key={paper.arxiv_id}
                paper={paper}
                isSelected={index === currentIndex}
                onClick={() => setCurrentIndex(index)}
              />
            ))
          ) : (
            renderEmptyState()
          )}
        </div>
      </div>

      {/* Right: Paper detail */}
      <div className="flex-1 min-w-0 overflow-y-auto bg-[var(--canvas-dark)]">
        {hasPapers ? (
          <PaperCard
            key={displayedPapers[currentIndex].arxiv_id}
            paper={displayedPapers[currentIndex]}
            onFeedback={handleFeedback}
          />
        ) : (
          renderEmptyState()
        )}
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col lg:flex-row">
      {/* Mobile */}
      <div className="flex flex-col h-full lg:hidden">{renderMobile()}</div>
      {/* Desktop */}
      <div className="hidden lg:block h-full w-full">{renderDesktop()}</div>
    </div>
  );
}
