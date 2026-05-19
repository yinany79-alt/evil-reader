"use client";

import { useState } from "react";
import { useLanguage } from "@/components/LanguageContext";

interface FeedbackButtonsProps {
  currentFeedback?: "like" | "neutral" | "dislike";
  onFeedback: (rating: "like" | "neutral" | "dislike" | undefined) => void;
  onViewPaper: () => void;
}

export default function FeedbackButtons({
  currentFeedback,
  onFeedback,
  onViewPaper,
}: FeedbackButtonsProps) {
  const [animating, setAnimating] = useState<string | null>(null);
  const { t } = useLanguage();

  function handleClick(rating: "like" | "neutral" | "dislike") {
    const isToggleOff = currentFeedback === rating;
    setAnimating(rating);
    setTimeout(() => setAnimating(null), 300);
    onFeedback(isToggleOff ? undefined : rating);
  }

  return (
    <div className="flex items-center justify-center gap-1 py-2.5 border-t border-[var(--surface-dark-soft)]">
      <button
        onClick={() => handleClick("like")}
        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
          currentFeedback === "like"
            ? "bg-[var(--accent-green)]/15 text-[var(--accent-green)] ring-1 ring-[var(--accent-green)]/30"
            : "text-[var(--body)] hover:text-[var(--accent-green)] hover:bg-[var(--accent-green)]/8"
        } ${animating === "like" ? "animate-like-bounce" : ""} active:scale-95`}
      >
        {t("feedback.like")}
      </button>
      <button
        onClick={() => handleClick("neutral")}
        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
          currentFeedback === "neutral"
            ? "bg-[var(--accent-orange)]/15 text-[var(--accent-orange)] ring-1 ring-[var(--accent-orange)]/30"
            : "text-[var(--body)] hover:text-[var(--accent-orange)] hover:bg-[var(--accent-orange)]/8"
        } active:scale-95`}
      >
        {t("feedback.neutral")}
      </button>
      <button
        onClick={() => handleClick("dislike")}
        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
          currentFeedback === "dislike"
            ? "bg-[var(--accent-red)]/15 text-[var(--accent-red)] ring-1 ring-[var(--accent-red)]/30"
            : "text-[var(--body)] hover:text-[var(--accent-red)] hover:bg-[var(--accent-red)]/8"
        } ${animating === "dislike" ? "animate-shake" : ""} active:scale-95`}
      >
        {t("feedback.dislike")}
      </button>

      <span className="w-px h-4 bg-[var(--surface-dark-soft)] mx-2" />

      <button
        onClick={onViewPaper}
        className="px-3 py-1.5 rounded-md text-xs font-medium text-[var(--body)] hover:text-[var(--accent-blue)] hover:bg-[var(--accent-blue)]/8 transition-all active:scale-95"
      >
        {t("feedback.viewOriginal")}
      </button>
    </div>
  );
}
