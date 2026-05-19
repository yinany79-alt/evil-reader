"use client";

import { useState, useEffect } from "react";
import type { AppSettings, ResearchDomain } from "@/lib/types";
import { fetchSettings, saveSettings, updatePreferences, exportConfig, importConfig } from "@/lib/api";
import { useLanguage } from "@/components/LanguageContext";
import { useTheme } from "@/components/ThemeContext";
import { useToast } from "@/components/Toast";
import Modal from "@/components/Modal";
import { DOMAIN_PRESETS } from "@/lib/presets";
import { Bot, FlaskConical, ClipboardList, Brain, RefreshCw, Save, Plus, Trash2, Download, Upload, Sun, Moon } from "lucide-react";

const MODEL_OPTIONS = [
  "glm-5",
  "glm-5.1",
  "claude-opus-4-6",
  "claude-sonnet-4-6",
  "claude-haiku-4-5-20251001",
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddDomain, setShowAddDomain] = useState(false);
  const [newDomainName, setNewDomainName] = useState("");
  const { t, setLanguage: setGlobalLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  useEffect(() => {
    fetchSettings()
      .then(setSettings)
      .catch((err: Error) => toast({ type: "error", message: err.message }))
      .finally(() => setLoading(false));
  }, [toast]);

  async function handleSave() {
    if (!settings) return;
    setSaving(true);
    try {
      await saveSettings(settings);
      const lang = settings.general.language;
      if (lang === "en" || lang === "zh") setGlobalLanguage(lang);
      toast({ type: "success", message: t("settings.saved") });
    } catch (err) {
      toast({ type: "error", message: err instanceof Error ? err.message : "Unknown error" });
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdatePreferences() {
    try {
      const result = await updatePreferences();
      toast({ type: "success", message: result.changes.summary });
    } catch (err) {
      toast({ type: "error", message: err instanceof Error ? err.message : "Unknown error" });
    }
  }

  function updateDomain(name: string, field: keyof ResearchDomain, value: unknown) {
    if (!settings) return;
    setSettings({
      ...settings,
      research: {
        ...settings.research,
        research_domains: {
          ...settings.research.research_domains,
          [name]: {
            ...settings.research.research_domains[name],
            [field]: value,
          },
        },
      },
    });
  }

  function addDomain() {
    const name = newDomainName.trim();
    if (!name || !settings) return;
    setSettings({
      ...settings,
      research: {
        ...settings.research,
        research_domains: {
          ...settings.research.research_domains,
          [name]: { keywords: [], arxiv_categories: [], priority: 5 },
        },
      },
    });
    setNewDomainName("");
    setShowAddDomain(false);
  }

  function removeDomain(name: string) {
    if (!settings) return;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { [name]: _removed, ...rest } = settings.research.research_domains;
    setSettings({
      ...settings,
      research: {
        ...settings.research,
        research_domains: rest,
      },
    });
  }

  function addPreset(presetIndex: number) {
    if (!settings) return;
    const preset = DOMAIN_PRESETS[presetIndex];
    const lang = settings.general.language === "en" ? "en" : "zh";
    const name = lang === "zh" ? preset.nameZh : preset.name;
    setSettings({
      ...settings,
      research: {
        ...settings.research,
        research_domains: {
          ...settings.research.research_domains,
          [name]: {
            keywords: preset.keywords,
            arxiv_categories: preset.arxiv_categories,
            priority: 5,
          },
        },
      },
    });
  }

  async function handleExportConfig() {
    try {
      const blob = await exportConfig();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "config.yaml";
      a.click();
      URL.revokeObjectURL(url);
      toast({ type: "success", message: t("settings.configExported") });
    } catch {
      toast({ type: "error", message: "Export failed" });
    }
  }

  function handleImportConfig() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".yaml,.yml";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const content = await file.text();
        await importConfig(content);
        toast({ type: "success", message: t("settings.configImported") });
        // Reload settings
        const newSettings = await fetchSettings();
        setSettings(newSettings);
      } catch (err) {
        toast({ type: "error", message: err instanceof Error ? err.message : "Import failed" });
      }
    };
    input.click();
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[var(--accent-blue)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="h-full flex items-center justify-center text-[var(--accent-red)]">
        Failed to load settings
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 lg:px-6 py-4 lg:py-6 max-w-3xl mx-auto space-y-4 lg:space-y-5">
      <Section title={t("settings.claudeConfig")} icon={Bot} color="var(--accent-blue)">
        <p className="text-xs text-[var(--body)] mb-3">
          {t("settings.claudeConfigDesc")}
        </p>
        <Field label={t("settings.modelSelection")}>
          <select
            value={settings.claude.model}
            onChange={(e) =>
              setSettings({
                ...settings,
                claude: { ...settings.claude, model: e.target.value },
              })
            }
            className="w-full bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] rounded px-3 py-2 text-sm lg:text-base text-[var(--ink)]"
          >
            {MODEL_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("settings.apiKeyLabel")}>
          <input
            type="password"
            value={settings.claude.api_key}
            onChange={(e) =>
              setSettings({
                ...settings,
                claude: { ...settings.claude, api_key: e.target.value },
              })
            }
            className="w-full bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] rounded px-3 py-2 text-sm lg:text-base text-[var(--ink)]"
            placeholder={t("settings.apiKeyPlaceholder")}
          />
        </Field>
        <Field label={t("settings.baseUrlLabel")}>
          <input
            type="text"
            value={settings.claude.base_url}
            onChange={(e) =>
              setSettings({
                ...settings,
                claude: { ...settings.claude, base_url: e.target.value },
              })
            }
            className="w-full bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] rounded px-3 py-2 text-sm lg:text-base text-[var(--ink)]"
            placeholder={t("settings.baseUrlPlaceholder")}
          />
        </Field>
      </Section>

      <Section title={t("settings.researchInterests")} icon={FlaskConical} color="var(--accent-green)">
        {Object.entries(settings.research.research_domains).map(
          ([name, domain]) => (
            <div
              key={name}
              className="bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] rounded p-3 mb-3"
            >
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium font-display text-[var(--accent-blue)]">
                  {name}
                </span>
                <button
                  onClick={() => removeDomain(name)}
                  className="p-1 text-[var(--body)] hover:text-[var(--accent-red)] transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <Field label={t("settings.priority", { value: domain.priority })}>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={domain.priority}
                  onChange={(e) =>
                    updateDomain(name, "priority", parseInt(e.target.value))
                  }
                  className="w-full"
                />
              </Field>
              <Field label={t("settings.keywords")}>
                <input
                  type="text"
                  value={domain.keywords.join(", ")}
                  onChange={(e) =>
                    updateDomain(
                      name,
                      "keywords",
                      e.target.value.split(",").map((s: string) => s.trim()).filter(Boolean)
                    )
                  }
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--surface-dark-soft)] rounded px-3 py-1.5 text-xs text-[var(--ink)]"
                  placeholder="keyword1, keyword2, ..."
                />
              </Field>
              <Field label={t("settings.arxivCategories")}>
                <input
                  type="text"
                  value={domain.arxiv_categories.join(", ")}
                  onChange={(e) =>
                    updateDomain(
                      name,
                      "arxiv_categories",
                      e.target.value.split(",").map((s: string) => s.trim()).filter(Boolean)
                    )
                  }
                  className="w-full bg-[var(--bg-secondary)] border border-[var(--surface-dark-soft)] rounded px-3 py-1.5 text-xs text-[var(--ink)]"
                  placeholder="cs.AI, cs.CV, ..."
                />
              </Field>
            </div>
          )
        )}
        <button
          onClick={() => setShowAddDomain(true)}
          className="w-full py-2 border border-dashed border-[var(--surface-dark-soft)] rounded text-sm text-[var(--body)] hover:text-[var(--ink)] hover:border-[var(--accent-blue)] transition-colors flex items-center justify-center gap-2"
        >
          <Plus size={14} />
          {t("settings.addDomain")}
        </button>

        {/* Preset templates */}
        <div className="mt-3 flex items-center gap-2">
          <span className="text-[11px] font-mono-label text-[var(--body)]">
            {t("settings.presetTemplates")}
          </span>
          <select
            onChange={(e) => {
              if (e.target.value) {
                addPreset(parseInt(e.target.value));
                e.target.value = "";
              }
            }}
            defaultValue=""
            className="flex-1 bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] rounded px-2 py-1 text-[11px] text-[var(--ink)]"
          >
            <option value="" disabled>
              {t("settings.selectPreset")}
            </option>
            {DOMAIN_PRESETS.map((p, i) => (
              <option key={i} value={i}>
                {p.nameZh} ({p.name})
              </option>
            ))}
          </select>
        </div>
      </Section>

      <Section title={t("settings.generalSettings")} icon={ClipboardList} color="var(--accent-orange)">
        <Field label={t("settings.language")}>
          <select
            value={settings.general.language}
            onChange={(e) =>
              setSettings({
                ...settings,
                general: { ...settings.general, language: e.target.value },
                research: { ...settings.research, language: e.target.value },
              })
            }
            className="bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] rounded px-3 py-2 text-sm text-[var(--ink)]"
          >
            <option value="zh">中文</option>
            <option value="en">English</option>
          </select>
        </Field>
        <Field label={t("settings.theme")}>
          <button
            onClick={toggleTheme}
            className="flex items-center gap-2 px-3 py-2 rounded bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] text-sm text-[var(--ink)] hover:border-[var(--accent-blue)]/50 transition-colors"
          >
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            {theme === "dark" ? t("settings.lightMode") : t("settings.darkMode")}
          </button>
        </Field>
        <Field label="Semantic Scholar API Key">
          <input
            type="text"
            value={settings.general.semantic_scholar_api_key}
            onChange={(e) =>
              setSettings({
                ...settings,
                general: {
                  ...settings.general,
                  semantic_scholar_api_key: e.target.value,
                },
                research: {
                  ...settings.research,
                  semantic_scholar_api_key: e.target.value,
                },
              })
            }
            className="w-full bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] rounded px-3 py-2 text-sm lg:text-base text-[var(--ink)]"
            placeholder={t("settings.optional")}
          />
        </Field>
      </Section>

      <Section title={t("settings.preferenceUpdate")} icon={Brain} color="var(--accent-periwinkle)">
        <button
          onClick={handleUpdatePreferences}
          className="w-full py-2 bg-[var(--accent-periwinkle)]/10 border border-[var(--accent-periwinkle)]/30 rounded text-sm text-[var(--accent-periwinkle)] hover:bg-[var(--accent-periwinkle)]/20 transition-colors flex items-center justify-center gap-2"
        >
          <RefreshCw size={14} />
          {t("settings.triggerPreferenceAnalysis")}
        </button>
      </Section>

      {/* Config import/export */}
      <div className="flex gap-2">
        <button
          onClick={handleExportConfig}
          className="flex-1 py-2 border border-[var(--surface-dark-soft)] rounded text-sm text-[var(--body)] hover:text-[var(--ink)] hover:border-[var(--accent-blue)] transition-colors flex items-center justify-center gap-2"
        >
          <Download size={14} />
          {t("settings.exportConfig")}
        </button>
        <button
          onClick={handleImportConfig}
          className="flex-1 py-2 border border-[var(--surface-dark-soft)] rounded text-sm text-[var(--body)] hover:text-[var(--ink)] hover:border-[var(--accent-blue)] transition-colors flex items-center justify-center gap-2"
        >
          <Upload size={14} />
          {t("settings.importConfig")}
        </button>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full py-3 bg-[var(--ink)] text-[var(--canvas-dark)] rounded font-mono-label text-sm lg:text-base hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
      >
        <Save size={16} />
        {saving ? t("settings.saving") : t("settings.saveSettings")}
      </button>

      <div className="h-4" />

      {/* Add Domain Modal */}
      <Modal
        open={showAddDomain}
        onClose={() => { setShowAddDomain(false); setNewDomainName(""); }}
        title={t("settings.addDomain")}
      >
        <input
          type="text"
          value={newDomainName}
          onChange={(e) => setNewDomainName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") addDomain();
          }}
          placeholder={t("settings.newDomainPrompt")}
          className="w-full bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] rounded px-3 py-2 text-sm text-[var(--ink)] placeholder-[var(--body)]"
          autoFocus
        />
        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={() => { setShowAddDomain(false); setNewDomainName(""); }}
            className="px-4 py-2 rounded text-sm text-[var(--body)] hover:text-[var(--ink)]"
          >
            {t("favorites.cancel")}
          </button>
          <button
            onClick={addDomain}
            disabled={!newDomainName.trim()}
            className="px-4 py-2 rounded bg-[var(--ink)] text-[var(--canvas-dark)] text-sm font-mono-label disabled:opacity-50"
          >
            {t("favorites.confirm")}
          </button>
        </div>
      </Modal>
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  color,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-[var(--bg-secondary)] border border-[var(--surface-dark-soft)] rounded p-4 lg:p-5">
      <h2
        className="font-medium font-display text-sm lg:text-base mb-3 flex items-center gap-2"
        style={{ color }}
      >
        <Icon size={16} />
        {title}
      </h2>
      {children}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-3">
      <label className="block text-[11px] font-mono-label text-[var(--body)] mb-1">
        {label}
      </label>
      {children}
    </div>
  );
}
