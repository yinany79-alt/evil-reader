"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from "react";
import type { Paper, PapersResponse } from "@/lib/types";
import {
  fetchPapers as apiFetchPapers,
  fetchPapersWithFocus,
  filterPapers as apiFilterPapers,
  fetchDeepAnalysis,
  generateDeepAnalysis,
  fetchBookmarks,
  addBookmarkApi,
  removeBookmarkApi,
  fetchStatus,
} from "@/lib/api";
import { useLanguage } from "@/components/LanguageContext";

export type AnalysisStage =
  | "checking_cache"
  | "generating"
  | "extracting_images"
  | "done"
  | "error";

export interface DeepAnalysisState {
  stage: AnalysisStage;
  markdown: string | null;
  error: string | null;
  startTime: number;
}

interface PapersContextValue {
  papers: Paper[];
  setPapers: React.Dispatch<React.SetStateAction<Paper[]>>;
  currentIndex: number;
  setCurrentIndex: React.Dispatch<React.SetStateAction<number>>;
  date: string;
  dateRange: string;
  setDateRange: (range: string) => void;
  loading: boolean;
  error: string | null;
  feedbackCount: number;
  setFeedbackCount: React.Dispatch<React.SetStateAction<number>>;
  updatingPrefs: boolean;
  setUpdatingPrefs: React.Dispatch<React.SetStateAction<boolean>>;
  focusInput: string;
  setFocusInput: React.Dispatch<React.SetStateAction<string>>;
  activeFocus: string;
  filtering: boolean;
  loadPapers: (targetDate: string, range?: string) => void;
  handleSearch: (focus: string) => void;
  handleFilter: (focus: string) => void;
  handleClear: () => void;
  initialized: boolean;
  getAnalysisState: (arxivId: string) => DeepAnalysisState | undefined;
  startAnalysis: (paper: Paper, force?: boolean) => void;
  bookmarkedIds: Set<string>;
  toggleBookmark: (arxivId: string, title: string) => Promise<boolean>;
  analyzedIds: Set<string>;
}

const PapersContext = createContext<PapersContextValue | null>(null);

export function usePapersContext() {
  const ctx = useContext(PapersContext);
  if (!ctx) throw new Error("usePapersContext must be used within PapersProvider");
  return ctx;
}

export function PapersProvider({ children }: { children: React.ReactNode }) {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [date] = useState(new Date().toISOString().slice(0, 10));
  const [dateRange, setDateRangeState] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedbackCount, setFeedbackCount] = useState(0);
  const [updatingPrefs, setUpdatingPrefs] = useState(false);
  const [focusInput, setFocusInput] = useState("");
  const [activeFocus, setActiveFocus] = useState("");
  const [filtering, setFiltering] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [analysisMap, setAnalysisMap] = useState<Map<string, DeepAnalysisState>>(new Map());
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [analyzedIds, setAnalyzedIds] = useState<Set<string>>(new Set());

  const getAnalysisState = useCallback((arxivId: string) => analysisMap.get(arxivId), [analysisMap]);

  const toggleBookmark = useCallback(async (arxivId: string, title: string): Promise<boolean> => {
    const isBookmarked = bookmarkedIds.has(arxivId);
    try {
      if (isBookmarked) {
        await removeBookmarkApi(arxivId);
        setBookmarkedIds((prev) => { const next = new Set(prev); next.delete(arxivId); return next; });
        return false;
      } else {
        await addBookmarkApi(arxivId, title);
        setBookmarkedIds((prev) => new Set(prev).add(arxivId));
        return true;
      }
    } catch {
      return isBookmarked;
    }
  }, [bookmarkedIds]);

  // Load bookmarks + analyzed status on mount
  useEffect(() => {
    fetchBookmarks()
      .then((data) => {
        setBookmarkedIds(new Set(data.bookmarks.map((b) => b.arxivId)));
      })
      .catch(() => {});
    fetchStatus()
      .then((data) => {
        setAnalyzedIds(new Set(data.analyzedIds));
      })
      .catch(() => {});
  }, []);

  const startAnalysis = useCallback((paper: Paper, force = false) => {
    const existing = analysisMap.get(paper.arxiv_id);
    if (!force && existing && (existing.stage === "generating" || existing.stage === "extracting_images")) return;

    const initialState: DeepAnalysisState = {
      stage: "checking_cache",
      markdown: null,
      error: null,
      startTime: Date.now(),
    };
    setAnalysisMap((prev) => new Map(prev).set(paper.arxiv_id, initialState));

    // Step 1: check cache
    fetchDeepAnalysis(paper.arxiv_id)
      .then((cached) => {
        if (cached) {
          setAnalysisMap((prev) =>
            new Map(prev).set(paper.arxiv_id, { ...prev.get(paper.arxiv_id)!, stage: "done", markdown: cached })
          );
          setAnalyzedIds((prev) => new Set(prev).add(paper.arxiv_id));
          return;
        }
        // Step 2: generate
        setAnalysisMap((prev) =>
          new Map(prev).set(paper.arxiv_id, { ...prev.get(paper.arxiv_id)!, stage: "generating" })
        );
        return generateDeepAnalysis(paper).then((md) => {
          setAnalysisMap((prev) =>
            new Map(prev).set(paper.arxiv_id, { ...prev.get(paper.arxiv_id)!, stage: "done", markdown: md })
          );
          setAnalyzedIds((prev) => new Set(prev).add(paper.arxiv_id));
        });
      })
      .catch((err) => {
        setAnalysisMap((prev) =>
          new Map(prev).set(paper.arxiv_id, {
            ...prev.get(paper.arxiv_id)!,
            stage: "error",
            error: err instanceof Error ? err.message : "Analysis failed",
          })
        );
      });
  }, [analysisMap]);

  // Use ref to track if a search is in-flight so navigation doesn't kill it
  const abortRef = useRef(false);

  const loadPapers = useCallback((targetDate: string, range?: string) => {
    setLoading(true);
    setError(null);
    abortRef.current = false;
    const effectiveRange = range ?? dateRange;
    apiFetchPapers(targetDate, effectiveRange || undefined)
      .then((data: PapersResponse) => {
        if (abortRef.current) return;
        setPapers(data.papers);
        setCurrentIndex(0);
        setFeedbackCount(data.papers.filter((p) => p.feedback).length);
        setInitialized(true);
      })
      .catch((err: Error) => {
        if (abortRef.current) return;
        setError(err.message);
      })
      .finally(() => {
        if (!abortRef.current) setLoading(false);
      });
  }, [dateRange]);

  const handleSearch = useCallback(
    (focus: string) => {
      if (!focus.trim()) {
        loadPapers(date);
        setActiveFocus("");
        return;
      }
      setLoading(true);
      setError(null);
      setActiveFocus(focus);
      abortRef.current = false;
      fetchPapersWithFocus(date, focus, dateRange || undefined)
        .then((data) => {
          if (abortRef.current) return;
          setPapers(data.papers);
          setCurrentIndex(0);
          setFeedbackCount(data.papers.filter((p) => p.feedback).length);
        })
        .catch((err: unknown) => {
          if (abortRef.current) return;
          setError(err instanceof Error ? err.message : "Search failed");
        })
        .finally(() => {
          if (!abortRef.current) setLoading(false);
        });
    },
    [date, loadPapers]
  );

  const handleFilter = useCallback(
    (focus: string) => {
      if (!focus.trim() || papers.length === 0) return;
      setFiltering(true);
      setActiveFocus(focus);
      abortRef.current = false;
      apiFilterPapers(date, focus)
        .then((data) => {
          if (abortRef.current) return;
          setPapers(data.papers);
          setCurrentIndex(0);
          setFeedbackCount(data.papers.filter((p) => p.feedback).length);
        })
        .catch((err: unknown) => {
          if (abortRef.current) return;
          setError(err instanceof Error ? err.message : "Filter failed");
        })
        .finally(() => {
          if (!abortRef.current) setFiltering(false);
        });
    },
    [date, papers.length]
  );

  const handleClear = useCallback(() => {
    setActiveFocus("");
    setFocusInput("");
    loadPapers(date);
  }, [date, loadPapers]);

  const setDateRange = useCallback((range: string) => {
    setDateRangeState(range);
    setInitialized(false);
    loadPapers(date, range);
  }, [date, loadPapers]);

  // Initial load
  useEffect(() => {
    if (!initialized && !loading) {
      loadPapers(date);
    }
  }, [date, initialized, loading, loadPapers]);

  // Re-fetch when language changes (after initial load)
  const { language } = useLanguage();
  const prevLangRef = useRef(language);
  useEffect(() => {
    if (prevLangRef.current !== language && initialized) {
      prevLangRef.current = language;
      // Force reload: server will use new language for cache key + prompts
      if (activeFocus) {
        handleSearch(activeFocus);
      } else {
        setInitialized(false);
      }
    }
  }, [language, initialized, activeFocus, handleSearch]);

  const value = useMemo<PapersContextValue>(
    () => ({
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
      loadPapers,
      handleSearch,
      handleFilter,
      handleClear,
      initialized,
      getAnalysisState,
      startAnalysis,
      bookmarkedIds,
      toggleBookmark,
      analyzedIds,
    }),
    [
      papers, currentIndex, date, dateRange, loading, error,
      feedbackCount, updatingPrefs, focusInput, activeFocus, filtering,
      initialized, setDateRange, loadPapers, handleSearch, handleFilter, handleClear,
      analysisMap, getAnalysisState, startAnalysis,
      bookmarkedIds, toggleBookmark, analyzedIds,
    ]
  );

  return (
    <PapersContext.Provider value={value}>
      {children}
    </PapersContext.Provider>
  );
}
