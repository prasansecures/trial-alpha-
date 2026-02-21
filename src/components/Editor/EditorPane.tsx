import { useState, useEffect, useCallback } from 'react';
import { Edit2, Eye, Columns, BookOpen, Star, StarOff, MoreHorizontal, Trash2, Copy } from 'lucide-react';
import { useAppStore } from '../../store';
import { MarkdownEditor } from './MarkdownEditor';
import { MarkdownPreview } from './MarkdownPreview';
import { wordCount, readingTime, formatDate } from '../../utils/noteUtils';
import type { EditorMode } from '../../types';

export function EditorPane() {
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const notes = useAppStore((s) => s.notes);
  const tabs = useAppStore((s) => s.tabs);
  const activeTabId = useAppStore((s) => s.activeTabId);
  const editorMode = useAppStore((s) => s.editorMode);
  const theme = useAppStore((s) => s.theme);
  const setEditorMode = useAppStore((s) => s.setEditorMode);
  const updateNote = useAppStore((s) => s.updateNote);
  const deleteNote = useAppStore((s) => s.deleteNote);
  const closeTab = useAppStore((s) => s.closeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const addBookmark = useAppStore((s) => s.addBookmark);
  const removeBookmark = useAppStore((s) => s.removeBookmark);
  const isBookmarked = useAppStore((s) => s.isBookmarked);
  const openNote = useAppStore((s) => s.openNote);

  const [editorValue, setEditorValue] = useState('');
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [isRenamingTitle, setIsRenamingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState('');

  const activeNote = activeNoteId ? notes[activeNoteId] : null;
  const bookmarked = activeNoteId ? isBookmarked(activeNoteId) : false;

  useEffect(() => {
    if (activeNote) {
      setEditorValue(activeNote.content);
      setTitleInput(activeNote.title);
    }
  }, [activeNoteId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleEditorChange = useCallback(
    (value: string) => {
      setEditorValue(value);
    },
    []
  );

  const handleTitleBlur = () => {
    if (activeNoteId && titleInput.trim()) {
      updateNote(activeNoteId, { title: titleInput.trim() });
    }
    setIsRenamingTitle(false);
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTitleBlur();
    } else if (e.key === 'Escape') {
      setTitleInput(activeNote?.title || '');
      setIsRenamingTitle(false);
    }
  };

  const handleBookmarkToggle = () => {
    if (!activeNoteId) return;
    if (bookmarked) {
      removeBookmark(activeNoteId);
    } else {
      addBookmark(activeNoteId);
    }
  };

  const handleDelete = () => {
    if (!activeNoteId) return;
    if (window.confirm('Delete this note? This cannot be undone.')) {
      deleteNote(activeNoteId);
    }
    setShowMoreMenu(false);
  };

  const handleDuplicate = () => {
    if (!activeNote) return;
    // Create duplicate by opening a new note with same content
    const newNote = useAppStore.getState().createNote(activeNote.folder);
    updateNote(newNote.id, {
      title: `${activeNote.title} (copy)`,
      content: activeNote.content,
      tags: [...activeNote.tags],
    });
    openNote(newNote.id);
    setShowMoreMenu(false);
  };

  const bgClass = theme === 'dark' ? 'bg-obsidian-bg' : 'bg-white';
  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const textClass = theme === 'dark' ? 'text-obsidian-text' : 'text-gray-900';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-500';
  const surfaceClass = theme === 'dark' ? 'bg-obsidian-surface' : 'bg-gray-100';

  if (!activeNote) {
    return (
      <div className={`flex-1 flex flex-col items-center justify-center ${bgClass}`}>
        <BookOpen size={64} className={mutedClass} style={{ opacity: 0.3 }} />
        <p className={`mt-4 text-lg ${mutedClass}`}>No note selected</p>
        <p className={`text-sm ${mutedClass}`}>
          Create or select a note from the sidebar
        </p>
      </div>
    );
  }

  const modeButtons: { mode: EditorMode; icon: React.ReactNode; label: string }[] = [
    { mode: 'edit', icon: <Edit2 size={14} />, label: 'Edit' },
    { mode: 'split', icon: <Columns size={14} />, label: 'Split' },
    { mode: 'preview', icon: <Eye size={14} />, label: 'Preview' },
  ];

  return (
    <div className={`flex-1 flex flex-col min-w-0 ${bgClass}`}>
      {/* Tab Bar */}
      <div className={`flex items-center border-b ${borderClass} ${surfaceClass} overflow-x-auto`}>
        {tabs.map((tab) => (
          <div
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 cursor-pointer min-w-0 border-r ${borderClass} group relative ${
              tab.id === activeTabId
                ? theme === 'dark'
                  ? 'bg-obsidian-bg text-obsidian-text border-t-2 border-t-obsidian-purple'
                  : 'bg-white text-gray-900 border-t-2 border-t-purple-500'
                : `${mutedClass} hover:${textClass}`
            }`}
            style={{ maxWidth: 200 }}
          >
            {tab.isDirty && (
              <span className="w-2 h-2 rounded-full bg-obsidian-purple flex-shrink-0" />
            )}
            <span className="truncate text-sm">{tab.title}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
              className={`flex-shrink-0 opacity-0 group-hover:opacity-100 rounded p-0.5 ${
                theme === 'dark' ? 'hover:bg-obsidian-surface2' : 'hover:bg-gray-200'
              }`}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className={`flex items-center justify-between px-4 py-2 border-b ${borderClass} ${surfaceClass} flex-shrink-0`}>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {isRenamingTitle ? (
            <input
              autoFocus
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              onBlur={handleTitleBlur}
              onKeyDown={handleTitleKeyDown}
              className={`text-sm font-semibold border rounded px-2 py-0.5 min-w-0 flex-1 max-w-xs ${
                theme === 'dark'
                  ? 'bg-obsidian-surface border-obsidian-border text-obsidian-text'
                  : 'bg-white border-gray-300 text-gray-900'
              }`}
            />
          ) : (
            <h2
              className={`text-sm font-semibold truncate cursor-pointer hover:opacity-70 transition-opacity ${textClass}`}
              onDoubleClick={() => setIsRenamingTitle(true)}
              title="Double-click to rename"
            >
              {activeNote.title}
            </h2>
          )}
          <span className={`text-xs flex-shrink-0 ${mutedClass}`}>
            {formatDate(activeNote.updatedAt)}
          </span>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {/* Mode buttons */}
          <div className={`flex items-center rounded border ${borderClass} overflow-hidden`}>
            {modeButtons.map(({ mode, icon, label }) => (
              <button
                key={mode}
                onClick={() => setEditorMode(mode)}
                title={label}
                className={`flex items-center gap-1 px-2 py-1 text-xs transition-colors ${
                  editorMode === mode
                    ? theme === 'dark'
                      ? 'bg-obsidian-purple text-white'
                      : 'bg-purple-500 text-white'
                    : `${mutedClass} hover:${textClass}`
                }`}
              >
                {icon}
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Bookmark */}
          <button
            onClick={handleBookmarkToggle}
            title={bookmarked ? 'Remove bookmark' : 'Add bookmark'}
            className={`p-1.5 rounded transition-colors ${
              bookmarked
                ? 'text-obsidian-yellow'
                : `${mutedClass} hover:text-obsidian-yellow`
            }`}
          >
            {bookmarked ? <Star size={15} fill="currentColor" /> : <StarOff size={15} />}
          </button>

          {/* More menu */}
          <div className="relative">
            <button
              onClick={() => setShowMoreMenu(!showMoreMenu)}
              className={`p-1.5 rounded transition-colors ${mutedClass} hover:${textClass}`}
            >
              <MoreHorizontal size={15} />
            </button>
            {showMoreMenu && (
              <div
                className={`absolute right-0 top-full mt-1 w-48 rounded shadow-lg border z-50 animate-fadeIn ${
                  theme === 'dark'
                    ? 'bg-obsidian-surface border-obsidian-border'
                    : 'bg-white border-gray-200'
                }`}
              >
                <button
                  onClick={handleDuplicate}
                  className={`flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-obsidian-surface2 ${textClass}`}
                >
                  <Copy size={14} /> Duplicate note
                </button>
                <hr className={borderClass} />
                <button
                  onClick={handleDelete}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-obsidian-red hover:bg-obsidian-surface2"
                >
                  <Trash2 size={14} /> Delete note
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Editor/Preview area */}
      <div className="flex-1 flex min-h-0">
        {(editorMode === 'edit' || editorMode === 'split') && (
          <div className={`${editorMode === 'split' ? 'w-1/2 border-r' : 'w-full'} ${borderClass} flex flex-col min-h-0`}>
            <MarkdownEditor
              noteId={activeNoteId!}
              value={editorValue}
              onChange={handleEditorChange}
            />
          </div>
        )}
        {(editorMode === 'preview' || editorMode === 'split') && (
          <div className={`${editorMode === 'split' ? 'w-1/2' : 'w-full'} flex flex-col min-h-0`}>
            <MarkdownPreview content={editorValue} />
          </div>
        )}
      </div>

      {/* Status bar */}
      <div className={`flex items-center justify-between px-4 py-1 border-t ${borderClass} text-xs ${mutedClass} flex-shrink-0`}>
        <div className="flex items-center gap-4">
          <span>{wordCount(editorValue)} words</span>
          <span>{editorValue.length} chars</span>
          <span>{readingTime(editorValue)}</span>
        </div>
        <div className="flex items-center gap-2">
          {activeNote.tags.length > 0 && (
            <span>
              {activeNote.tags.map((t) => `#${t}`).join(' ')}
            </span>
          )}
          <span>Markdown</span>
        </div>
      </div>

      {/* Click outside to close more menu */}
      {showMoreMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowMoreMenu(false)}
        />
      )}
    </div>
  );
}
