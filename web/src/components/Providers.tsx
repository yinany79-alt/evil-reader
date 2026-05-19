"use client";

import { ThemeProvider } from "@/components/ThemeContext";
import { PapersProvider } from "@/components/PapersContext";
import { LanguageProvider } from "@/components/LanguageContext";
import { ToastProvider } from "@/components/Toast";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <LanguageProvider>
          <PapersProvider>
            {children}
          </PapersProvider>
        </LanguageProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
