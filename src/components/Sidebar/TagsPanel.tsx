import { useMemo, useState } from 'react';
import { Tag, FileText } from 'lucide-react';
import { useAppStore } from '../../store';
import { getAllTags } from '../../utils/noteUtils';

export function TagsPanel() {
  const notes = useAppStore((s) => s.notes);
  const theme = useAppStore((s) => s.theme);
  const openNote = useAppStore((s) => s.openNote);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const tags = useMemo(() => getAllTags(notes), [notes]);

  const notesWithTag = useMemo(() => {
    if (!selectedTag) return [];
    return Object.values(notes).filter((n) => n.tags.includes(selectedTag));
  }, [notes, selectedTag]);

  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const textClass = theme === 'dark' ? 'text-obsidian-text' : 'text-gray-900';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-500';

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className={`px-3 py-2 border-b ${borderClass} flex-shrink-0`}>
        <span className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
          Tags
        </span>
      </div>

      {selectedTag ? (
        /* Notes with selected tag */
        <div className="flex flex-col h-full">
          <div className={`px-3 py-2 border-b ${borderClass} flex items-center gap-2 flex-shrink-0`}>
            <button
              onClick={() => setSelectedTag(null)}
              className={`text-xs ${mutedClass} hover:${textClass}`}
            >
              ← All tags
            </button>
            <span className={`text-xs font-medium text-obsidian-purple`}>#{selectedTag}</span>
          </div>
          <div className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
            {notesWithTag.map((note) => (
              <button
                key={note.id}
                onClick={() => openNote(note.id)}
                className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded text-xs ${
                  theme === 'dark'
                    ? 'hover:bg-obsidian-surface text-obsidian-muted hover:text-obsidian-text'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
                }`}
              >
                <FileText size={12} className="flex-shrink-0" />
                <span className="truncate">{note.title}</span>
              </button>
            ))}
            {notesWithTag.length === 0 && (
              <div className={`text-xs ${mutedClass} px-2 py-4 text-center`}>No notes with this tag</div>
            )}
          </div>
        </div>
      ) : (
        /* Tag list */
        <div className="flex-1 overflow-y-auto py-2 px-2">
          {tags.length === 0 ? (
            <div className={`flex flex-col items-center justify-center py-12 ${mutedClass}`}>
              <Tag size={32} style={{ opacity: 0.3 }} />
              <p className="mt-2 text-xs">No tags yet</p>
              <p className="text-xs">Add tags with #tagname in notes</p>
            </div>
          ) : (
            <div className="space-y-1">
              {tags.map(({ tag, count }) => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(tag)}
                  className={`w-full text-left flex items-center justify-between px-2 py-1.5 rounded text-xs group transition-colors ${
                    theme === 'dark'
                      ? 'hover:bg-obsidian-surface text-obsidian-muted hover:text-obsidian-text'
                      : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Tag size={12} className="text-obsidian-purple flex-shrink-0" />
                    <span className="font-medium">#{tag}</span>
                  </div>
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full ${
                      theme === 'dark' ? 'bg-obsidian-surface2' : 'bg-gray-200'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
