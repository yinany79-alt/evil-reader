"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/LanguageContext";
import { useTheme } from "@/components/ThemeContext";
import { Newspaper, Star, Settings, Search, Sun, Moon, Home } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  href: string;
  icon: LucideIcon;
  labelKey: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", icon: Home, labelKey: "nav.home" },
  { href: "/papers", icon: Newspaper, labelKey: "nav.papers" },
  { href: "/analyze", icon: Search, labelKey: "nav.analyze" },
  { href: "/favorites", icon: Star, labelKey: "nav.favorites" },
  { href: "/settings", icon: Settings, labelKey: "nav.settings" },
];

export default function NavBar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      <button
        onClick={toggleTheme}
        className="fixed top-3 right-3 z-40 p-2 rounded-full glass shadow-sm text-[var(--body)] hover:text-[var(--ink)] transition-colors"
        aria-label="Toggle theme"
      >
        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
      </button>
      <nav className="flex-shrink-0 flex glass-strong">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center py-2 lg:py-3 text-xs lg:text-sm transition-colors ${
                isActive
                  ? "text-[var(--ink)]"
                  : "text-[var(--body)] hover:text-[var(--ink)]"
              }`}
            >
              <Icon size={18} strokeWidth={isActive ? 2 : 1.5} />
              <span className="mt-0.5 font-mono-label text-[10px] lg:text-[11px]">
                {t(item.labelKey)}
              </span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
