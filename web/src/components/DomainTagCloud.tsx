"use client";

import { useMemo } from "react";
import type { Paper } from "@/lib/types";
import { getDomainStyle } from "@/lib/icons";

interface DomainTagCloudProps {
  papers: Paper[];
  activeDomain: string | null;
  onSelectDomain: (domain: string | null) => void;
}

export default function DomainTagCloud({
  papers,
  activeDomain,
  onSelectDomain,
}: DomainTagCloudProps) {
  const domainCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of papers) {
      map.set(p.matched_domain, (map.get(p.matched_domain) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([domain, count]) => ({ domain, count }))
      .sort((a, b) => b.count - a.count);
  }, [papers]);

  if (domainCounts.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {domainCounts.map(({ domain, count }) => {
        const isActive = activeDomain === domain;
        const style = getDomainStyle(domain);
        return (
          <button
            key={domain}
            onClick={() => onSelectDomain(isActive ? null : domain)}
            className={`px-2 py-1 rounded-md text-[10px] font-mono-label transition-all ${
              isActive
                ? "ring-1 ring-[var(--accent-blue)]/60 shadow-sm scale-105"
                : "hover:scale-105"
            } ${style.bg} ${style.text}`}
            title={`${domain}: ${count} 篇`}
          >
            {domain} <span className="opacity-70">({count})</span>
          </button>
        );
      })}
      {activeDomain && (
        <button
          onClick={() => onSelectDomain(null)}
          className="px-2 py-1 rounded-md text-[10px] font-mono-label bg-[var(--surface-dark-soft)] text-[var(--body)] hover:bg-[var(--surface-hover)] transition-colors"
        >
          清除
        </button>
      )}
    </div>
  );
}
