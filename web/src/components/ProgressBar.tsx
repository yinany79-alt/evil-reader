"use client";

import { Calendar, Check } from "lucide-react";

interface ProgressBarProps {
  current: number;
  total: number;
  date: string;
  feedbackCount: number;
}

export default function ProgressBar({
  current,
  total,
  date,
  feedbackCount,
}: ProgressBarProps) {
  const progress = total > 0 ? ((current + 1) / total) * 100 : 0;

  return (
    <div className="flex-shrink-0 px-4 py-2 flex items-center justify-between bg-[var(--canvas-dark)]/80 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <Calendar size={13} className="text-[var(--body)]" />
        <span className="text-xs font-medium">{date}</span>
      </div>

      <div className="flex-1 mx-4 h-1 bg-[var(--surface-dark-soft)] rounded-full overflow-hidden">
        <div
          className="h-full bg-[var(--accent-blue)] rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex items-center gap-2">
        <span className="bg-[var(--surface-dark-soft)] text-[var(--ink)] px-2 py-0.5 rounded-md text-[10px] font-mono-label font-medium">
          {current + 1}/{total}
        </span>
        {feedbackCount > 0 && (
          <span className="flex items-center gap-0.5 text-[10px] text-[var(--accent-green)]">
            <Check size={10} />
            {feedbackCount}
          </span>
        )}
      </div>
    </div>
  );
}
