import { useMemo } from 'react';
import { Link, FileText } from 'lucide-react';
import { useAppStore } from '../../store';
import { findBacklinks, extractWikiLinks } from '../../utils/noteUtils';

export function BacklinksPanel() {
  const notes = useAppStore((s) => s.notes);
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const theme = useAppStore((s) => s.theme);
  const openNote = useAppStore((s) => s.openNote);

  const activeNote = activeNoteId ? notes[activeNoteId] : null;

  const backlinks = useMemo(
    () => (activeNoteId ? findBacklinks(notes, activeNoteId) : []),
    [notes, activeNoteId]
  );

  const outgoingLinks = useMemo(() => {
    if (!activeNote) return [];
    const linkTitles = extractWikiLinks(activeNote.content);
    return linkTitles
      .map((title) => {
        const note = Object.values(notes).find(
          (n) => n.title.toLowerCase() === title.toLowerCase()
        );
        return { title, note: note || null };
      });
  }, [activeNote, notes]);

  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-500';

  if (!activeNote) {
    return (
      <div className={`flex flex-col items-center justify-center h-full ${mutedClass}`}>
        <Link size={32} style={{ opacity: 0.3 }} />
        <p className="mt-2 text-xs">No note selected</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Backlinks section */}
      <div className={`px-3 py-2 border-b ${borderClass} flex-shrink-0`}>
        <span className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
          Backlinks ({backlinks.length})
        </span>
      </div>

      <div className={`border-b ${borderClass}`}>
        {backlinks.length === 0 ? (
          <div className={`px-3 py-4 text-xs ${mutedClass} text-center`}>
            No notes link to this note
          </div>
        ) : (
          <div className="py-1">
            {backlinks.map((note) => (
              <button
                key={note.id}
                onClick={() => openNote(note.id)}
                className={`w-full text-left flex items-center gap-2 px-3 py-1.5 text-xs transition-colors ${
                  theme === 'dark'
                    ? 'hover:bg-obsidian-surface text-obsidian-muted hover:text-obsidian-text'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
                }`}
              >
                <FileText size={12} className="flex-shrink-0 text-obsidian-purple" />
                <span className="truncate">{note.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Outgoing links section */}
      <div className={`px-3 py-2 border-b ${borderClass} flex-shrink-0`}>
        <span className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
          Links ({outgoingLinks.length})
        </span>
      </div>

      <div className="py-1">
        {outgoingLinks.length === 0 ? (
          <div className={`px-3 py-4 text-xs ${mutedClass} text-center`}>
            No wiki links in this note
          </div>
        ) : (
          outgoingLinks.map(({ title, note }) => (
            <button
              key={title}
              onClick={() => note && openNote(note.id)}
              disabled={!note}
              className={`w-full text-left flex items-center gap-2 px-3 py-1.5 text-xs transition-colors ${
                note
                  ? theme === 'dark'
                    ? 'hover:bg-obsidian-surface text-obsidian-muted hover:text-obsidian-text'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
                  : `${mutedClass} opacity-50 cursor-not-allowed`
              }`}
            >
              <FileText
                size={12}
                className={`flex-shrink-0 ${note ? 'text-obsidian-blue' : 'text-obsidian-red'}`}
              />
              <span className="truncate">{title}</span>
              {!note && <span className={`text-xs ${mutedClass}`}>(missing)</span>}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
