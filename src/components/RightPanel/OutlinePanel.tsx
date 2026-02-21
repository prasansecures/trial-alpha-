import { useMemo } from 'react';
import { List } from 'lucide-react';
import { useAppStore } from '../../store';
import { extractOutline } from '../../utils/noteUtils';

export function OutlinePanel() {
  const notes = useAppStore((s) => s.notes);
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const theme = useAppStore((s) => s.theme);

  const activeNote = activeNoteId ? notes[activeNoteId] : null;

  const outline = useMemo(
    () => (activeNote ? extractOutline(activeNote.content) : []),
    [activeNote]
  );

  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-500';
  const textClass = theme === 'dark' ? 'text-obsidian-text' : 'text-gray-900';

  if (!activeNote) {
    return (
      <div className={`flex flex-col items-center justify-center h-full ${mutedClass}`}>
        <List size={32} style={{ opacity: 0.3 }} />
        <p className="mt-2 text-xs">No note selected</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className={`px-3 py-2 border-b ${borderClass} flex-shrink-0`}>
        <span className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
          Outline
        </span>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {outline.length === 0 ? (
          <div className={`px-3 py-4 text-xs ${mutedClass} text-center`}>
            No headings in this note
          </div>
        ) : (
          <div className="space-y-0.5 px-2">
            {outline.map((item, idx) => (
              <button
                key={idx}
                className={`w-full text-left text-xs py-1 px-2 rounded transition-colors ${
                  theme === 'dark'
                    ? 'hover:bg-obsidian-surface text-obsidian-muted hover:text-obsidian-text'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
                }`}
                style={{ paddingLeft: `${(item.level - 1) * 12 + 8}px` }}
              >
                <span
                  className={`mr-1 font-mono ${
                    item.level === 1
                      ? 'text-obsidian-purple'
                      : item.level === 2
                      ? 'text-obsidian-blue'
                      : 'text-obsidian-teal'
                  }`}
                >
                  {'#'.repeat(item.level)}
                </span>
                <span className={`${item.level === 1 ? `font-semibold ${textClass}` : ''}`}>
                  {item.text}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
