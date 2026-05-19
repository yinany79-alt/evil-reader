"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { Paper, FavoriteFolder, Bookmark as BookmarkType } from "@/lib/types";
import { useFavoritesContext } from "@/components/FavoritesContext";
import { useLanguage } from "@/components/LanguageContext";
import { fetchBookmarks, removeBookmarkApi } from "@/lib/api";
import { Folder, Pencil, Trash2, Star, ChevronRight, X, Bookmark as BookmarkIcon } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useToast } from "@/components/Toast";

function PaperItem({
  paper,
  onRemove,
  onDragStart,
  t,
}: {
  paper: Paper;
  onRemove: (id: string) => void;
  onDragStart: (e: React.DragEvent, id: string) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, paper.arxiv_id)}
      className="bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] rounded p-3 hover:border-[var(--accent-blue)]/50 transition-colors cursor-grab active:cursor-grabbing group flex items-start gap-3"
    >
      <div
        className="flex-1 min-w-0 cursor-pointer"
        onClick={() => window.open(paper.arxiv_url || paper.pdf_url, "_blank")}
      >
        <h3 className="text-sm font-medium font-display text-[var(--ink)] group-hover:text-[var(--accent-blue)] transition-colors line-clamp-2">
          {paper.title}
        </h3>
        <div className="flex items-center gap-2 mt-1">
          {paper.matched_domain && (
            <span className="text-[10px] font-mono-label px-1.5 py-0.5 rounded bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]">
              {paper.matched_domain}
            </span>
          )}
          <span className="text-[10px] text-[var(--body)]">
            {paper.authors.slice(0, 2).join(", ")}
            {paper.authors.length > 2 ? " et al." : ""}
          </span>
          <span className="text-[10px] text-[var(--body)]">
            {paper.published_date?.slice(0, 10)}
          </span>
        </div>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove(paper.arxiv_id);
        }}
        className="flex-shrink-0 p-1 text-[var(--body)] hover:text-[var(--accent-red)] transition-colors opacity-0 group-hover:opacity-100"
        title={t("favorites.removeFavorite")}
      >
        <X size={14} />
      </button>
    </div>
  );
}

function FolderSection({
  folder,
  papers,
  expanded,
  onToggle,
  onDelete,
  onRename,
  onRemovePaper,
  onDragStart,
  onDrop,
  dragOverId,
  onDragOver,
  onDragLeave,
  t,
}: {
  folder: FavoriteFolder;
  papers: Paper[];
  expanded: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onRename: (name: string) => void;
  onRemovePaper: (id: string) => void;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDrop: (e: React.DragEvent) => void;
  dragOverId: string | null;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(folder.name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const isDragOver = dragOverId === folder.id;

  return (
    <div
      className={`rounded border transition-colors ${isDragOver ? "border-[var(--accent-blue)] bg-[var(--accent-blue)]/5" : "border-[var(--surface-dark-soft)]"}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="flex items-center gap-2 px-3 py-2 cursor-pointer" onClick={onToggle}>
        <ChevronRight size={12} className={`text-[var(--body)] transition-transform ${expanded ? "rotate-90" : ""}`} />
        <Folder size={14} className="text-[var(--accent-orange)]" />
        {editing ? (
          <input
            ref={inputRef}
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onRename(editName);
                setEditing(false);
              }
              if (e.key === "Escape") {
                setEditName(folder.name);
                setEditing(false);
              }
            }}
            onBlur={() => {
              onRename(editName);
              setEditing(false);
            }}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 bg-transparent text-sm text-[var(--ink)] border-b border-[var(--accent-blue)] outline-none"
          />
        ) : (
          <span className="flex-1 text-sm font-medium font-display text-[var(--ink)]">{folder.name}</span>
        )}
        <span className="text-[11px] font-mono-label text-[var(--body)]">{papers.length}</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setEditing(true);
          }}
          className="p-0.5 text-[var(--body)] hover:text-[var(--accent-blue)]"
          title={t("favorites.rename")}
        >
          <Pencil size={12} />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="p-0.5 text-[var(--body)] hover:text-[var(--accent-red)]"
          title={t("favorites.deleteFolder")}
        >
          <Trash2 size={12} />
        </button>
      </div>
      {expanded && (
        <div className="px-3 pb-2 space-y-1.5">
          {papers.length === 0 ? (
            <p className="text-[11px] font-mono-label text-[var(--body)] py-2 text-center">
              {t("favorites.dragHint")}
            </p>
          ) : (
            papers.map((p) => (
              <PaperItem
                key={p.arxiv_id}
                paper={p}
                onRemove={onRemovePaper}
                onDragStart={onDragStart}
                t={t}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function FavoritesPage() {
  const {
    papers,
    folders,
    loading,
    createFolder: createFolderFn,
    deleteFolder: deleteFolderFn,
    renameFolder: renameFolderFn,
    movePaper,
    removeFavorite: removeFavoriteFn,
  } = useFavoritesContext();
  const { t } = useLanguage();
  const toast = useToast();

  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewFolder, setShowNewFolder] = useState(false);
  const newFolderRef = useRef<HTMLInputElement>(null);
  const [bookmarks, setBookmarks] = useState<BookmarkType[]>([]);
  const [expandedBookmark, setExpandedBookmark] = useState<string | null>(null);

  const loadBookmarks = useCallback(() => {
    fetchBookmarks()
      .then((data) => setBookmarks(data.bookmarks))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

  useEffect(() => {
    if (showNewFolder) newFolderRef.current?.focus();
  }, [showNewFolder]);

  const folderPaperIds = new Set(folders.flatMap((f) => f.paperIds));
  const uncategorized = papers.filter((p) => !folderPaperIds.has(p.arxiv_id));
  const paperMap = new Map(papers.map((p) => [p.arxiv_id, p]));

  const handleCreateFolder = async () => {
    const name = newFolderName.trim();
    if (!name) return;
    await createFolderFn(name);
    setNewFolderName("");
    setShowNewFolder(false);
  };

  const handleRemoveBookmark = async (arxivId: string) => {
    await removeBookmarkApi(arxivId);
    loadBookmarks();
    toast({ type: "success", message: "已取消收藏" });
  };

  const handleDragStart = (e: React.DragEvent, arxivId: string) => {
    e.dataTransfer.setData("text/plain", arxivId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = async (e: React.DragEvent, folderId: string | null) => {
    e.preventDefault();
    setDragOverFolderId(null);
    const arxivId = e.dataTransfer.getData("text/plain");
    if (!arxivId) return;
    await movePaper(arxivId, folderId);
  };

  const toggleFolder = (id: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (loading && papers.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-[var(--accent-blue)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 px-4 lg:px-6 py-3 border-b border-[var(--surface-dark-soft)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-base lg:text-lg font-bold font-display text-[var(--ink)]">{t("favorites.title")}</h1>
            <span className="text-[11px] font-mono-label text-[var(--body)]">{t("favorites.count", { count: papers.length })}</span>
          </div>
          {showNewFolder ? (
            <div className="flex items-center gap-1.5">
              <input
                ref={newFolderRef}
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCreateFolder();
                  if (e.key === "Escape") {
                    setShowNewFolder(false);
                    setNewFolderName("");
                  }
                }}
                placeholder={t("favorites.folderName")}
                className="px-2 py-1 rounded bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] text-xs text-[var(--ink)] placeholder-[var(--body)] focus:outline-none focus:border-[var(--accent-blue)] w-28"
              />
              <button
                onClick={handleCreateFolder}
                className="px-2 py-1 rounded bg-[var(--ink)] text-[var(--canvas-dark)] text-[11px] font-mono-label"
              >
                {t("favorites.confirm")}
              </button>
              <button
                onClick={() => {
                  setShowNewFolder(false);
                  setNewFolderName("");
                }}
                className="px-2 py-1 rounded text-[11px] text-[var(--body)]"
              >
                {t("favorites.cancel")}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowNewFolder(true)}
              className="px-3 py-1 rounded bg-[var(--ink)] text-[var(--canvas-dark)] text-[11px] font-mono-label"
            >
              {t("favorites.newFolder")}
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 lg:px-6 py-3 space-y-3 max-w-5xl mx-auto w-full">
        {papers.length === 0 && bookmarks.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 mt-16">
            <Star size={48} className="text-[var(--body)]" />
            <p className="text-sm text-[var(--body)]">{t("favorites.empty")}</p>
          </div>
        ) : null}

        {/* Bookmarks section */}
        {bookmarks.length > 0 && (
          <div>
            <div className="flex items-center gap-2 px-1 py-1.5">
              <BookmarkIcon size={14} className="text-[var(--accent-blue)]" />
              <span className="text-[11px] font-mono-label text-[var(--accent-blue)]">已收藏分析</span>
              <span className="text-[11px] font-mono-label text-[var(--body)]">{bookmarks.length}</span>
            </div>
            <div className="space-y-2">
              {bookmarks.map((bm) => {
                const isExpanded = expandedBookmark === bm.arxivId;
                const preview = bm.markdown
                  .replace(/^---[\s\S]*?---\s*/, "")
                  .split("\n")
                  .filter((l) => l.trim())
                  .slice(0, 3)
                  .join(" ")
                  .slice(0, 120);
                return (
                  <div
                    key={bm.arxivId}
                    className="bg-[var(--bg-primary)] border border-[var(--surface-dark-soft)] rounded overflow-hidden"
                  >
                    <div
                      className="flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-[var(--surface-hover)] transition-colors"
                      onClick={() => setExpandedBookmark(isExpanded ? null : bm.arxivId)}
                    >
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-[var(--ink)] line-clamp-1">{bm.title}</h3>
                        <p className="text-[10px] text-[var(--body)] mt-0.5 line-clamp-1">{preview}...</p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveBookmark(bm.arxivId);
                        }}
                        className="flex-shrink-0 p-1 text-[var(--body)] hover:text-[var(--accent-red)] transition-colors"
                        title="取消收藏"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="border-t border-[var(--surface-dark-soft)] px-4 py-3 max-h-[60vh] overflow-y-auto paper-analysis">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {bm.markdown.replace(/^---[\s\S]*?---\s*/, "")}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {papers.length > 0 && (
          <>
            {folders.map((folder) => {
              const folderPapers = folder.paperIds
                .map((id) => paperMap.get(id))
                .filter((p): p is Paper => !!p);

              return (
                <FolderSection
                  key={folder.id}
                  folder={folder}
                  papers={folderPapers}
                  expanded={expandedFolders.has(folder.id)}
                  onToggle={() => toggleFolder(folder.id)}
                  onDelete={() => deleteFolderFn(folder.id)}
                  onRename={(name) => renameFolderFn(folder.id, name)}
                  onRemovePaper={removeFavoriteFn}
                  onDragStart={handleDragStart}
                  onDrop={(e) => handleDrop(e, folder.id)}
                  dragOverId={dragOverFolderId}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverFolderId(folder.id);
                  }}
                  onDragLeave={() => setDragOverFolderId(null)}
                  t={t}
                />
              );
            })}

            <div
              className={`rounded border transition-colors ${dragOverFolderId === "__uncategorized" ? "border-[var(--accent-blue)] bg-[var(--accent-blue)]/5" : "border-transparent"}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverFolderId("__uncategorized");
              }}
              onDragLeave={() => setDragOverFolderId(null)}
              onDrop={(e) => handleDrop(e, null)}
            >
              {(uncategorized.length > 0 || folders.length > 0) && (
                <div className="flex items-center gap-2 px-1 py-1.5">
                  <span className="text-[11px] font-mono-label text-[var(--body)]">
                    {folders.length > 0 ? t("favorites.uncategorized") : t("favorites.all")}
                  </span>
                  <span className="text-[11px] font-mono-label text-[var(--body)]">{uncategorized.length}</span>
                </div>
              )}
              <div className="space-y-1.5">
                {uncategorized.map((paper) => (
                  <PaperItem
                    key={paper.arxiv_id}
                    paper={paper}
                    onRemove={removeFavoriteFn}
                    onDragStart={handleDragStart}
                    t={t}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
