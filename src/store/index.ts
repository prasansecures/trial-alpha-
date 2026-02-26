import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Note,
  Folder,
  Tab,
  PanelView,
  RightPanelView,
  EditorMode,
  Theme,
  Bookmark,
} from '../types';
import {
  aoCreateNote,
  aoUpdateNote,
  aoDeleteNote,
  aoSaveFolders,
} from '../lib/ao';

interface AppState {
  // Notes
  notes: Record<string, Note>;
  activeNoteId: string | null;

  // Tabs
  tabs: Tab[];
  activeTabId: string | null;

  // Folders
  folders: Record<string, Folder>;

  // UI State
  theme: Theme;
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  leftSidebarWidth: number;
  rightSidebarWidth: number;
  leftPanelView: PanelView;
  rightPanelView: RightPanelView;
  editorMode: EditorMode;
  commandPaletteOpen: boolean;
  searchQuery: string;
  globalSearchQuery: string;

  // Bookmarks
  bookmarks: Bookmark[];

  // Recent notes
  recentNoteIds: string[];

  // AO / Arweave
  aoProcessId: string | null;
  walletAddress: string | null;
  aoSyncing: boolean;
  aoError: string | null;

  // Actions
  createNote: (folder?: string) => Note;
  updateNote: (id: string, updates: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  openNote: (id: string) => void;
  closeTab: (tabId: string) => void;
  setActiveTab: (tabId: string) => void;

  createFolder: (name: string, parentPath?: string) => void;
  deleteFolder: (id: string) => void;
  toggleFolder: (id: string) => void;
  renameFolder: (id: string, newName: string) => void;

  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  toggleLeftSidebar: () => void;
  toggleRightSidebar: () => void;
  setLeftSidebarWidth: (width: number) => void;
  setRightSidebarWidth: (width: number) => void;
  setLeftPanelView: (view: PanelView) => void;
  setRightPanelView: (view: RightPanelView) => void;
  setEditorMode: (mode: EditorMode) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;
  setGlobalSearchQuery: (query: string) => void;

  addBookmark: (noteId: string) => void;
  removeBookmark: (noteId: string) => void;
  isBookmarked: (noteId: string) => boolean;

  renameNote: (id: string, newTitle: string) => void;

  // AO actions
  setAoProcessId: (id: string | null) => void;
  setWalletAddress: (addr: string | null) => void;
  loadNotesFromAO: (notes: Note[], folders: Folder[]) => void;
  setAoSyncing: (v: boolean) => void;
  setAoError: (e: string | null) => void;
}

function generateId(): string {
  return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}

const SAMPLE_NOTES: Record<string, Note> = {
  'welcome': {
    id: 'welcome',
    title: 'Welcome to Obsidian Clone',
    content: `# Welcome to Obsidian Clone

This is a fully-featured Obsidian-like note-taking application built with React and TypeScript.

## Features

- **Markdown Editor** — Full CodeMirror-powered editor with syntax highlighting
- **Preview Mode** — Rendered markdown with support for all GFM features
- **Split View** — Edit and preview side by side
- **Wiki Links** — Link notes with \`[[Note Title]]\` syntax
- **Graph View** — Visual graph of note connections
- **Backlinks** — See all notes that link to the current note
- **Tags** — Organize notes with \`#tags\`
- **Search** — Full-text search across all notes
- **Command Palette** — Quick access with \`Ctrl+P\`
- **Themes** — Dark and light mode support
- **Bookmarks** — Save frequently accessed notes

## Getting Started

1. Create a new note with the \`+\` button in the sidebar
2. Link notes using \`[[Note Title]]\` syntax
3. Add tags like \`#productivity\` or \`#ideas\`
4. Open the graph view to see connections
5. Use \`Ctrl+P\` to open the command palette

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| \`Ctrl+P\` | Command Palette |
| \`Ctrl+E\` | Toggle Edit/Preview |
| \`Ctrl+N\` | New Note |
| \`Ctrl+F\` | Search |
| \`Ctrl+B\` | Toggle Bold |
| \`Ctrl+I\` | Toggle Italic |

## Links

This note links to [[Getting Started]] and [[Markdown Guide]].

Tags: #welcome #obsidian #notes
`,
    path: 'welcome',
    folder: '/',
    tags: ['welcome', 'obsidian', 'notes'],
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 3600000,
  },
  'getting-started': {
    id: 'getting-started',
    title: 'Getting Started',
    content: `# Getting Started

Welcome! This guide will help you get started with Obsidian Clone.

## Creating Notes

Click the **+** button in the file explorer to create a new note. Notes are saved automatically as you type.

## Organizing Notes

You can organize notes into folders using the folder button in the sidebar.

## Linking Notes

Use \`[[Note Title]]\` to create a link to another note. For example:
- [[Welcome to Obsidian Clone]]
- [[Markdown Guide]]

## Tags

Add tags to your notes using the \`#tag\` syntax anywhere in your note body. Tags will appear in the Tags panel.

## Search

Press \`Ctrl+F\` or click the search icon to search across all your notes.

Tags: #guide #getting-started
`,
    path: 'getting-started',
    folder: '/',
    tags: ['guide', 'getting-started'],
    createdAt: Date.now() - 72000000,
    updatedAt: Date.now() - 7200000,
  },
  'markdown-guide': {
    id: 'markdown-guide',
    title: 'Markdown Guide',
    content: `# Markdown Guide

A comprehensive guide to Markdown formatting.

## Headers

# H1 Header
## H2 Header
### H3 Header
#### H4 Header

## Text Formatting

**Bold text** or __bold__
*Italic text* or _italic_
~~Strikethrough~~
\`Inline code\`

## Lists

### Unordered
- Item 1
- Item 2
  - Nested item
  - Another nested item
- Item 3

### Ordered
1. First item
2. Second item
3. Third item

## Links

[External Link](https://example.com)
[[Internal Wiki Link]]

## Code Blocks

\`\`\`javascript
function hello(name) {
  return \`Hello, \${name}!\`;
}
\`\`\`

\`\`\`python
def hello(name):
    return f"Hello, {name}!"
\`\`\`

## Tables

| Column 1 | Column 2 | Column 3 |
|----------|----------|----------|
| Cell 1   | Cell 2   | Cell 3   |
| Cell 4   | Cell 5   | Cell 6   |

## Blockquotes

> This is a blockquote.
> It can span multiple lines.
>
> And multiple paragraphs.

## Horizontal Rules

---

## Task Lists

- [x] Completed task
- [ ] Incomplete task
- [ ] Another task

Tags: #markdown #reference #formatting
`,
    path: 'markdown-guide',
    folder: '/',
    tags: ['markdown', 'reference', 'formatting'],
    createdAt: Date.now() - 50000000,
    updatedAt: Date.now() - 10000000,
  },
  'ideas': {
    id: 'ideas',
    title: 'Ideas',
    content: `# Ideas

A place to capture random thoughts and ideas.

## Project Ideas

- Build a personal knowledge base
- Create a habit tracker
- Develop a recipe manager
- Write a blog post series

## Reading List

- [ ] Deep Work by Cal Newport
- [ ] Atomic Habits by James Clear
- [x] The Pragmatic Programmer
- [ ] Clean Code

## Someday/Maybe

- Learn a new programming language
- Travel to Japan
- Start a podcast

See also: [[Getting Started]] and [[Welcome to Obsidian Clone]]

Tags: #ideas #brainstorming #todo
`,
    path: 'ideas',
    folder: '/',
    tags: ['ideas', 'brainstorming', 'todo'],
    createdAt: Date.now() - 30000000,
    updatedAt: Date.now() - 600000,
  },
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      notes: SAMPLE_NOTES,
      activeNoteId: 'welcome',
      tabs: [
        { id: 'tab-welcome', noteId: 'welcome', title: 'Welcome to Obsidian Clone', isDirty: false },
      ],
      activeTabId: 'tab-welcome',
      folders: {
        'root': {
          id: 'root',
          name: 'Vault',
          path: '/',
          parentPath: '',
          isExpanded: true,
        },
      },

      theme: 'dark',
      leftSidebarOpen: true,
      rightSidebarOpen: true,
      leftSidebarWidth: 260,
      rightSidebarWidth: 280,
      leftPanelView: 'explorer',
      rightPanelView: 'backlinks',
      editorMode: 'split',
      commandPaletteOpen: false,
      searchQuery: '',
      globalSearchQuery: '',

      bookmarks: [],
      recentNoteIds: ['welcome', 'getting-started', 'markdown-guide'],

      // AO / Arweave
      aoProcessId: null,
      walletAddress: null,
      aoSyncing: false,
      aoError: null,

      createNote: (folder = '/') => {
        const id = generateId();
        const title = 'Untitled';
        const note: Note = {
          id,
          title,
          content: `# ${title}\n\n`,
          path: id,
          folder,
          tags: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        const tabId = `tab-${id}`;
        set((state) => ({
          notes: { ...state.notes, [id]: note },
          tabs: [...state.tabs, { id: tabId, noteId: id, title, isDirty: false }],
          activeTabId: tabId,
          activeNoteId: id,
          recentNoteIds: [id, ...state.recentNoteIds.slice(0, 19)],
        }));
        // Persist to AO if connected
        const pid = get().aoProcessId;
        if (pid) aoCreateNote(pid, note).catch(console.error);
        return note;
      },

      updateNote: (id, updates) => {
        set((state) => {
          const note = state.notes[id];
          if (!note) return state;
          const updatedNote = { ...note, ...updates, updatedAt: Date.now() };
          const tabs = state.tabs.map((tab) =>
            tab.noteId === id
              ? { ...tab, title: updatedNote.title, isDirty: true }
              : tab
          );
          // Persist to AO if connected (debounced by the caller for content changes)
          const pid = get().aoProcessId;
          if (pid) aoUpdateNote(pid, { id, ...updates }).catch(console.error);
          return {
            notes: { ...state.notes, [id]: updatedNote },
            tabs,
          };
        });
      },

      deleteNote: (id) => {
        // Persist to AO first
        const pid = get().aoProcessId;
        if (pid) aoDeleteNote(pid, id).catch(console.error);
        set((state) => {
          const newNotes = { ...state.notes };
          delete newNotes[id];
          const newTabs = state.tabs.filter((t) => t.noteId !== id);
          const newActiveTabId =
            state.activeTabId === `tab-${id}`
              ? newTabs[newTabs.length - 1]?.id || null
              : state.activeTabId;
          const newActiveNoteId = newActiveTabId
            ? state.tabs.find((t) => t.id === newActiveTabId)?.noteId || null
            : null;
          return {
            notes: newNotes,
            tabs: newTabs,
            activeTabId: newActiveTabId,
            activeNoteId: newActiveNoteId,
            bookmarks: state.bookmarks.filter((b) => b.noteId !== id),
            recentNoteIds: state.recentNoteIds.filter((nid) => nid !== id),
          };
        });
      },

      openNote: (id) => {
        const state = get();
        const existingTab = state.tabs.find((t) => t.noteId === id);
        if (existingTab) {
          set({ activeTabId: existingTab.id, activeNoteId: id });
        } else {
          const note = state.notes[id];
          if (!note) return;
          const tabId = `tab-${id}`;
          set((s) => ({
            tabs: [...s.tabs, { id: tabId, noteId: id, title: note.title, isDirty: false }],
            activeTabId: tabId,
            activeNoteId: id,
            recentNoteIds: [id, ...s.recentNoteIds.filter((nid) => nid !== id).slice(0, 19)],
          }));
        }
      },

      closeTab: (tabId) => {
        set((state) => {
          const idx = state.tabs.findIndex((t) => t.id === tabId);
          const newTabs = state.tabs.filter((t) => t.id !== tabId);
          let newActiveTabId = state.activeTabId;
          let newActiveNoteId = state.activeNoteId;
          if (state.activeTabId === tabId) {
            const nextTab = newTabs[idx] || newTabs[idx - 1] || null;
            newActiveTabId = nextTab?.id || null;
            newActiveNoteId = nextTab?.noteId || null;
          }
          return { tabs: newTabs, activeTabId: newActiveTabId, activeNoteId: newActiveNoteId };
        });
      },

      setActiveTab: (tabId) => {
        const state = get();
        const tab = state.tabs.find((t) => t.id === tabId);
        if (tab) {
          set({ activeTabId: tabId, activeNoteId: tab.noteId });
        }
      },

      createFolder: (name, parentPath = '/') => {
        const id = generateId();
        const path = parentPath === '/' ? `/${name}` : `${parentPath}/${name}`;
        set((state) => {
          const newFolders = {
            ...state.folders,
            [id]: { id, name, path, parentPath, isExpanded: false },
          };
          const pid = get().aoProcessId;
          if (pid) aoSaveFolders(pid, newFolders).catch(console.error);
          return { folders: newFolders };
        });
      },

      deleteFolder: (id) => {
        set((state) => {
          const folder = state.folders[id];
          if (!folder) return state;
          const newFolders = { ...state.folders };
          delete newFolders[id];
          Object.values(newFolders).forEach((f) => {
            if (f.parentPath === folder.path) {
              delete newFolders[f.id];
            }
          });
          const pid = get().aoProcessId;
          if (pid) aoSaveFolders(pid, newFolders).catch(console.error);
          return { folders: newFolders };
        });
      },

      toggleFolder: (id) => {
        set((state) => ({
          folders: {
            ...state.folders,
            [id]: { ...state.folders[id], isExpanded: !state.folders[id].isExpanded },
          },
        }));
      },

      renameFolder: (id, newName) => {
        set((state) => {
          const folder = state.folders[id];
          if (!folder) return state;
          const newPath = folder.parentPath === '/'
            ? `/${newName}`
            : `${folder.parentPath}/${newName}`;
          return {
            folders: {
              ...state.folders,
              [id]: { ...folder, name: newName, path: newPath },
            },
          };
        });
      },

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      toggleLeftSidebar: () => set((s) => ({ leftSidebarOpen: !s.leftSidebarOpen })),
      toggleRightSidebar: () => set((s) => ({ rightSidebarOpen: !s.rightSidebarOpen })),
      setLeftSidebarWidth: (width) => set({ leftSidebarWidth: width }),
      setRightSidebarWidth: (width) => set({ rightSidebarWidth: width }),
      setLeftPanelView: (view) => set({ leftPanelView: view }),
      setRightPanelView: (view) => set({ rightPanelView: view }),
      setEditorMode: (mode) => set({ editorMode: mode }),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
      setSearchQuery: (query) => set({ searchQuery: query }),
      setGlobalSearchQuery: (query) => set({ globalSearchQuery: query }),

      addBookmark: (noteId) => {
        const state = get();
        const note = state.notes[noteId];
        if (!note || state.bookmarks.some((b) => b.noteId === noteId)) return;
        set((s) => ({
          bookmarks: [
            ...s.bookmarks,
            { id: generateId(), noteId, title: note.title, path: note.path, createdAt: Date.now() },
          ],
        }));
      },

      removeBookmark: (noteId) => {
        set((s) => ({ bookmarks: s.bookmarks.filter((b) => b.noteId !== noteId) }));
      },

      isBookmarked: (noteId) => {
        return get().bookmarks.some((b) => b.noteId === noteId);
      },

      renameNote: (id, newTitle) => {
        set((state) => {
          const note = state.notes[id];
          if (!note) return state;
          const updatedNote = { ...note, title: newTitle, updatedAt: Date.now() };
          const tabs = state.tabs.map((tab) =>
            tab.noteId === id ? { ...tab, title: newTitle } : tab
          );
          const pid = get().aoProcessId;
          if (pid) aoUpdateNote(pid, { id, title: newTitle }).catch(console.error);
          return { notes: { ...state.notes, [id]: updatedNote }, tabs };
        });
      },

      // ── AO / Arweave actions ────────────────────────────────────────────────
      setAoProcessId: (id) => set({ aoProcessId: id }),
      setWalletAddress: (addr) => set({ walletAddress: addr }),
      setAoSyncing: (v) => set({ aoSyncing: v }),
      setAoError: (e) => set({ aoError: e }),

      loadNotesFromAO: (notes, folders) => {
        const notesMap: Record<string, Note> = {};
        notes.forEach((n) => { notesMap[n.id] = n; });
        const foldersFromAO: Record<string, Folder> = {};
        folders.forEach((f) => { foldersFromAO[f.id] = f; });
        // Keep the root folder if not provided
        if (!foldersFromAO['root']) {
          foldersFromAO['root'] = {
            id: 'root', name: 'Vault', path: '/', parentPath: '', isExpanded: true,
          };
        }
        set((state) => ({
          notes: Object.keys(notesMap).length > 0 ? notesMap : state.notes,
          folders: Object.keys(foldersFromAO).length > 0 ? foldersFromAO : state.folders,
        }));
      },
    }),
    {
      name: 'obsidian-clone-storage',
      partialize: (state) => ({
        notes: state.notes,
        folders: state.folders,
        theme: state.theme,
        bookmarks: state.bookmarks,
        recentNoteIds: state.recentNoteIds,
        leftSidebarWidth: state.leftSidebarWidth,
        rightSidebarWidth: state.rightSidebarWidth,
        editorMode: state.editorMode,
        aoProcessId: state.aoProcessId,
        walletAddress: state.walletAddress,
      }),
    }
  )
);
