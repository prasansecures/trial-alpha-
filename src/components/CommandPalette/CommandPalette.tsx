import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Search, FileText, FilePlus, Sun, Moon, Eye, Edit2, Columns, Star, GitGraph, Link2, List, Info } from 'lucide-react';
import { useAppStore } from '../../store';
interface Command {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactNode;
  action: () => void;
  category: string;
}

export function CommandPalette() {
  const commandPaletteOpen = useAppStore((s) => s.commandPaletteOpen);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const notes = useAppStore((s) => s.notes);
  const theme = useAppStore((s) => s.theme);
  const createNote = useAppStore((s) => s.createNote);
  const openNote = useAppStore((s) => s.openNote);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setEditorMode = useAppStore((s) => s.setEditorMode);
  const setLeftPanelView = useAppStore((s) => s.setLeftPanelView);
  const setRightPanelView = useAppStore((s) => s.setRightPanelView);
  const toggleLeftSidebar = useAppStore((s) => s.toggleLeftSidebar);
  const toggleRightSidebar = useAppStore((s) => s.toggleRightSidebar);

  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setCommandPaletteOpen(false);
    setQuery('');
    setSelectedIdx(0);
  }, [setCommandPaletteOpen]);

  useEffect(() => {
    if (commandPaletteOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [commandPaletteOpen]);

  // Build commands
  const commands = useMemo((): Command[] => {
    const noteCommands: Command[] = Object.values(notes).map((note) => ({
      id: `open-${note.id}`,
      label: note.title,
      description: note.path,
      icon: <FileText size={14} />,
      action: () => {
        openNote(note.id);
        close();
      },
      category: 'Notes',
    }));

    const actionCommands: Command[] = [
      {
        id: 'new-note',
        label: 'New Note',
        description: 'Create a new note',
        icon: <FilePlus size={14} />,
        action: () => {
          const note = createNote();
          openNote(note.id);
          close();
        },
        category: 'Actions',
      },
      {
        id: 'toggle-theme',
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        description: 'Toggle color theme',
        icon: theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />,
        action: () => {
          toggleTheme();
          close();
        },
        category: 'Actions',
      },
      {
        id: 'mode-edit',
        label: 'Editor: Edit Mode',
        description: 'Show only the editor',
        icon: <Edit2 size={14} />,
        action: () => {
          setEditorMode('edit');
          close();
        },
        category: 'Editor',
      },
      {
        id: 'mode-preview',
        label: 'Editor: Preview Mode',
        description: 'Show only the preview',
        icon: <Eye size={14} />,
        action: () => {
          setEditorMode('preview');
          close();
        },
        category: 'Editor',
      },
      {
        id: 'mode-split',
        label: 'Editor: Split Mode',
        description: 'Show editor and preview side by side',
        icon: <Columns size={14} />,
        action: () => {
          setEditorMode('split');
          close();
        },
        category: 'Editor',
      },
      {
        id: 'toggle-left',
        label: 'Toggle Left Sidebar',
        description: 'Show or hide the left sidebar',
        icon: <List size={14} />,
        action: () => {
          toggleLeftSidebar();
          close();
        },
        category: 'View',
      },
      {
        id: 'toggle-right',
        label: 'Toggle Right Sidebar',
        description: 'Show or hide the right sidebar',
        icon: <Info size={14} />,
        action: () => {
          toggleRightSidebar();
          close();
        },
        category: 'View',
      },
      {
        id: 'show-search',
        label: 'Open Search',
        description: 'Search across all notes',
        icon: <Search size={14} />,
        action: () => {
          setLeftPanelView('search');
          close();
        },
        category: 'View',
      },
      {
        id: 'show-graph',
        label: 'Open Graph View',
        description: 'View note connections as a graph',
        icon: <GitGraph size={14} />,
        action: () => {
          setRightPanelView('graph');
          close();
        },
        category: 'View',
      },
      {
        id: 'show-backlinks',
        label: 'Open Backlinks',
        description: 'View notes that link to current note',
        icon: <Link2 size={14} />,
        action: () => {
          setRightPanelView('backlinks');
          close();
        },
        category: 'View',
      },
      {
        id: 'show-bookmarks',
        label: 'Open Bookmarks',
        description: 'View bookmarked notes',
        icon: <Star size={14} />,
        action: () => {
          setLeftPanelView('bookmarks');
          close();
        },
        category: 'View',
      },
    ];

    return [...actionCommands, ...noteCommands];
  }, [notes, theme, createNote, openNote, toggleTheme, setEditorMode, setLeftPanelView, setRightPanelView, toggleLeftSidebar, toggleRightSidebar, close]);

  const filtered = useMemo(() => {
    if (!query) return commands;
    const q = query.toLowerCase();
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        filtered[selectedIdx]?.action();
      } else if (e.key === 'Escape') {
        close();
      }
    },
    [filtered, selectedIdx, close]
  );

  // Scroll selected into view
  useEffect(() => {
    const el = listRef.current?.children[selectedIdx] as HTMLElement;
    el?.scrollIntoView({ block: 'nearest' });
  }, [selectedIdx]);

  if (!commandPaletteOpen) return null;

  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const bgClass = theme === 'dark' ? 'bg-obsidian-surface' : 'bg-white';
  const textClass = theme === 'dark' ? 'text-obsidian-text' : 'text-gray-900';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-500';
  // Group filtered commands by category
  const grouped: Record<string, Command[]> = {};
  filtered.forEach((cmd) => {
    if (!grouped[cmd.category]) grouped[cmd.category] = [];
    grouped[cmd.category].push(cmd);
  });

  let globalIdx = 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 command-overlay"
      style={{ background: 'rgba(0,0,0,0.6)' }}
      onClick={close}
    >
      <div
        className={`w-full max-w-xl rounded-xl shadow-2xl border overflow-hidden animate-fadeIn ${bgClass} ${borderClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className={`flex items-center gap-3 px-4 py-3 border-b ${borderClass}`}>
          <Search size={16} className={mutedClass} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command or search notes..."
            className={`flex-1 bg-transparent outline-none text-sm ${textClass} placeholder:${mutedClass}`}
          />
          <kbd className={`text-xs px-1.5 py-0.5 rounded border ${borderClass} ${mutedClass}`}>ESC</kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-96 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <div className={`px-4 py-8 text-center text-sm ${mutedClass}`}>
              No commands found
            </div>
          ) : (
            Object.entries(grouped).map(([category, cmds]) => (
              <div key={category}>
                <div className={`px-4 py-1.5 text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
                  {category}
                </div>
                {cmds.map((cmd) => {
                  const idx = globalIdx++;
                  return (
                    <button
                      key={cmd.id}
                      onClick={cmd.action}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      className={`w-full text-left flex items-center gap-3 px-4 py-2 text-sm transition-colors ${
                        idx === selectedIdx
                          ? theme === 'dark'
                            ? 'bg-obsidian-surface2 text-obsidian-text'
                            : 'bg-purple-50 text-purple-900'
                          : `${mutedClass} hover:${textClass}`
                      }`}
                    >
                      <span className={idx === selectedIdx ? 'text-obsidian-purple' : mutedClass}>
                        {cmd.icon}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className={`font-medium truncate ${textClass}`}>{cmd.label}</div>
                        {cmd.description && (
                          <div className={`text-xs truncate ${mutedClass}`}>{cmd.description}</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className={`px-4 py-2 border-t ${borderClass} flex items-center gap-4 text-xs ${mutedClass}`}>
          <span><kbd className="font-mono">↑↓</kbd> Navigate</span>
          <span><kbd className="font-mono">↵</kbd> Select</span>
          <span><kbd className="font-mono">Esc</kbd> Close</span>
        </div>
      </div>
    </div>
  );
}
