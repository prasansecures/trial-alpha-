import { useState, useCallback } from 'react';
import {
  FilePlus,
  FolderPlus,
  ChevronRight,
  ChevronDown,
  FileText,
  Folder as FolderIcon,
  FolderOpen,
  Trash2,
  Edit3,
  MoreHorizontal,
} from 'lucide-react';
import { useAppStore } from '../../store';
import type { Note, Folder } from '../../types';

function NoteItem({
  note,
  isActive,
  theme,
}: {
  note: Note;
  isActive: boolean;
  theme: string;
}) {
  const openNote = useAppStore((s) => s.openNote);
  const deleteNote = useAppStore((s) => s.deleteNote);
  const [showMenu, setShowMenu] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(note.title);
  const renameNote = useAppStore((s) => s.renameNote);

  const handleRename = () => {
    if (renameValue.trim()) {
      renameNote(note.id, renameValue.trim());
    } else {
      setRenameValue(note.title);
    }
    setIsRenaming(false);
  };

  return (
    <div
      className={`group relative flex items-center gap-2 px-2 py-1 rounded cursor-pointer text-sm ${
        isActive
          ? theme === 'dark'
            ? 'bg-obsidian-surface2 text-obsidian-text'
            : 'bg-purple-100 text-purple-900'
          : theme === 'dark'
          ? 'text-obsidian-muted hover:bg-obsidian-surface hover:text-obsidian-text'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      }`}
      onClick={() => !isRenaming && openNote(note.id)}
    >
      <FileText size={14} className="flex-shrink-0" />
      {isRenaming ? (
        <input
          autoFocus
          value={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
          onBlur={handleRename}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleRename();
            if (e.key === 'Escape') {
              setRenameValue(note.title);
              setIsRenaming(false);
            }
          }}
          onClick={(e) => e.stopPropagation()}
          className={`text-xs flex-1 border rounded px-1 ${
            theme === 'dark'
              ? 'bg-obsidian-surface border-obsidian-border text-obsidian-text'
              : 'bg-white border-gray-300 text-gray-900'
          }`}
        />
      ) : (
        <span className="flex-1 truncate text-xs">{note.title}</span>
      )}

      {/* Context menu button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          setShowMenu(!showMenu);
        }}
        className={`opacity-0 group-hover:opacity-100 p-0.5 rounded flex-shrink-0 ${
          theme === 'dark' ? 'hover:bg-obsidian-surface2' : 'hover:bg-gray-200'
        }`}
      >
        <MoreHorizontal size={12} />
      </button>

      {showMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowMenu(false)}
          />
          <div
            className={`absolute right-0 top-6 w-40 rounded shadow-lg border z-50 animate-fadeIn ${
              theme === 'dark'
                ? 'bg-obsidian-surface border-obsidian-border'
                : 'bg-white border-gray-200'
            }`}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsRenaming(true);
                setShowMenu(false);
              }}
              className={`flex items-center gap-2 w-full px-3 py-2 text-xs ${
                theme === 'dark'
                  ? 'text-obsidian-text hover:bg-obsidian-surface2'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Edit3 size={12} /> Rename
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm('Delete this note?')) {
                  deleteNote(note.id);
                }
                setShowMenu(false);
              }}
              className="flex items-center gap-2 w-full px-3 py-2 text-xs text-obsidian-red hover:bg-obsidian-surface2"
            >
              <Trash2 size={12} /> Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function FolderItem({
  folder,
  notes,
  activeNoteId,
  theme,
}: {
  folder: Folder;
  notes: Record<string, Note>;
  activeNoteId: string | null;
  theme: string;
}) {
  const toggleFolder = useAppStore((s) => s.toggleFolder);
  const createNote = useAppStore((s) => s.createNote);
  const deleteFolder = useAppStore((s) => s.deleteFolder);
  const openNote = useAppStore((s) => s.openNote);
  const [showMenu, setShowMenu] = useState(false);

  const folderNotes = Object.values(notes).filter((n) => n.folder === folder.path);

  const handleCreateNote = (e: React.MouseEvent) => {
    e.stopPropagation();
    const note = createNote(folder.path);
    openNote(note.id);
    if (!folder.isExpanded) toggleFolder(folder.id);
  };

  return (
    <div>
      <div
        className={`group flex items-center gap-1 px-2 py-1 rounded cursor-pointer text-sm ${
          theme === 'dark'
            ? 'text-obsidian-muted hover:bg-obsidian-surface hover:text-obsidian-text'
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        }`}
        onClick={() => toggleFolder(folder.id)}
      >
        <span className="flex-shrink-0">
          {folder.isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </span>
        {folder.isExpanded ? (
          <FolderOpen size={14} className="flex-shrink-0 text-obsidian-yellow" />
        ) : (
          <FolderIcon size={14} className="flex-shrink-0 text-obsidian-yellow" />
        )}
        <span className="flex-1 truncate text-xs font-medium">{folder.name}</span>
        <span className={`text-xs opacity-0 group-hover:opacity-100 ${theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-400'}`}>
          {folderNotes.length}
        </span>
        <button
          onClick={handleCreateNote}
          className={`opacity-0 group-hover:opacity-100 p-0.5 rounded ${
            theme === 'dark' ? 'hover:bg-obsidian-surface2' : 'hover:bg-gray-200'
          }`}
          title="New note in folder"
        >
          <FilePlus size={12} />
        </button>
        {folder.id !== 'root' && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className={`opacity-0 group-hover:opacity-100 p-0.5 rounded ${
              theme === 'dark' ? 'hover:bg-obsidian-surface2' : 'hover:bg-gray-200'
            }`}
          >
            <MoreHorizontal size={12} />
          </button>
        )}
      </div>

      {showMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
          <div
            className={`absolute ml-8 w-40 rounded shadow-lg border z-50 animate-fadeIn ${
              theme === 'dark'
                ? 'bg-obsidian-surface border-obsidian-border'
                : 'bg-white border-gray-200'
            }`}
          >
            <button
              onClick={() => {
                if (window.confirm('Delete folder? Notes inside will remain.')) {
                  deleteFolder(folder.id);
                }
                setShowMenu(false);
              }}
              className="flex items-center gap-2 w-full px-3 py-2 text-xs text-obsidian-red hover:bg-obsidian-surface2"
            >
              <Trash2 size={12} /> Delete folder
            </button>
          </div>
        </>
      )}

      {folder.isExpanded && (
        <div className="ml-4 border-l border-obsidian-border pl-2">
          {folderNotes.length === 0 ? (
            <div className={`text-xs px-2 py-1 italic ${theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-400'}`}>
              No notes
            </div>
          ) : (
            folderNotes
              .sort((a, b) => b.updatedAt - a.updatedAt)
              .map((note) => (
                <NoteItem
                  key={note.id}
                  note={note}
                  isActive={activeNoteId === note.id}
                  theme={theme}
                />
              ))
          )}
        </div>
      )}
    </div>
  );
}

export function FileExplorer() {
  const notes = useAppStore((s) => s.notes);
  const folders = useAppStore((s) => s.folders);
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const theme = useAppStore((s) => s.theme);
  const createNote = useAppStore((s) => s.createNote);
  const createFolder = useAppStore((s) => s.createFolder);
  const openNote = useAppStore((s) => s.openNote);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const handleCreateNote = useCallback(() => {
    const note = createNote('/');
    openNote(note.id);
  }, [createNote, openNote]);

  const handleCreateFolder = () => {
    if (newFolderName.trim()) {
      createFolder(newFolderName.trim());
      setNewFolderName('');
    }
    setIsCreatingFolder(false);
  };

  const rootFolder = folders['root'];
  const subFolders = Object.values(folders).filter(
    (f) => f.id !== 'root' && f.parentPath === '/'
  );

  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const textClass = theme === 'dark' ? 'text-obsidian-text' : 'text-gray-900';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-500';

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className={`flex items-center justify-between px-3 py-2 border-b ${borderClass} flex-shrink-0`}>
        <span className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
          Files
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={handleCreateNote}
            title="New note"
            className={`p-1 rounded transition-colors ${mutedClass} hover:${textClass}`}
          >
            <FilePlus size={14} />
          </button>
          <button
            onClick={() => setIsCreatingFolder(true)}
            title="New folder"
            className={`p-1 rounded transition-colors ${mutedClass} hover:${textClass}`}
          >
            <FolderPlus size={14} />
          </button>
        </div>
      </div>

      {/* New folder input */}
      {isCreatingFolder && (
        <div className={`px-3 py-2 border-b ${borderClass}`}>
          <input
            autoFocus
            placeholder="Folder name..."
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onBlur={handleCreateFolder}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreateFolder();
              if (e.key === 'Escape') {
                setNewFolderName('');
                setIsCreatingFolder(false);
              }
            }}
            className={`w-full text-xs border rounded px-2 py-1 ${
              theme === 'dark'
                ? 'bg-obsidian-surface2 border-obsidian-border text-obsidian-text'
                : 'bg-white border-gray-300 text-gray-900'
            }`}
          />
        </div>
      )}

      {/* File tree */}
      <div className="flex-1 overflow-y-auto py-2 px-1">
        {/* Root folder */}
        {rootFolder && (
          <FolderItem
            folder={rootFolder}
            notes={notes}
            activeNoteId={activeNoteId}
            theme={theme}
          />
        )}

        {/* Sub folders */}
        {subFolders.map((folder) => (
          <FolderItem
            key={folder.id}
            folder={folder}
            notes={notes}
            activeNoteId={activeNoteId}
            theme={theme}
          />
        ))}
      </div>

      {/* Stats */}
      <div className={`px-3 py-2 border-t ${borderClass} text-xs ${mutedClass} flex-shrink-0`}>
        {Object.keys(notes).length} notes · {Object.keys(folders).length - 1} folders
      </div>
    </div>
  );
}
