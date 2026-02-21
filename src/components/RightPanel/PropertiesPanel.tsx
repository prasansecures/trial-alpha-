import { useMemo } from 'react';
import { Info } from 'lucide-react';
import { useAppStore } from '../../store';
import { formatDate, wordCount, charCount, readingTime, extractFrontmatter } from '../../utils/noteUtils';

export function PropertiesPanel() {
  const notes = useAppStore((s) => s.notes);
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const theme = useAppStore((s) => s.theme);

  const activeNote = activeNoteId ? notes[activeNoteId] : null;

  const { frontmatter } = useMemo(
    () => (activeNote ? extractFrontmatter(activeNote.content) : { frontmatter: {}, body: '' }),
    [activeNote]
  );

  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-500';
  const textClass = theme === 'dark' ? 'text-obsidian-text' : 'text-gray-900';
  const surfaceClass = theme === 'dark' ? 'bg-obsidian-surface' : 'bg-gray-50';

  if (!activeNote) {
    return (
      <div className={`flex flex-col items-center justify-center h-full ${mutedClass}`}>
        <Info size={32} style={{ opacity: 0.3 }} />
        <p className="mt-2 text-xs">No note selected</p>
      </div>
    );
  }

  const properties = [
    { label: 'Created', value: formatDate(activeNote.createdAt) },
    { label: 'Modified', value: formatDate(activeNote.updatedAt) },
    { label: 'Words', value: wordCount(activeNote.content).toString() },
    { label: 'Characters', value: charCount(activeNote.content).toString() },
    { label: 'Reading time', value: readingTime(activeNote.content) },
    { label: 'Path', value: activeNote.path },
    { label: 'Folder', value: activeNote.folder || '/' },
  ];

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className={`px-3 py-2 border-b ${borderClass} flex-shrink-0`}>
        <span className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
          Properties
        </span>
      </div>

      <div className="flex-1 py-2 px-3 space-y-2">
        {properties.map(({ label, value }) => (
          <div key={label} className={`rounded p-2 ${surfaceClass}`}>
            <div className={`text-xs font-medium ${mutedClass} mb-0.5`}>{label}</div>
            <div className={`text-xs ${textClass} break-all`}>{value}</div>
          </div>
        ))}

        {/* Tags */}
        {activeNote.tags.length > 0 && (
          <div className={`rounded p-2 ${surfaceClass}`}>
            <div className={`text-xs font-medium ${mutedClass} mb-1`}>Tags</div>
            <div className="flex flex-wrap gap-1">
              {activeNote.tags.map((tag) => (
                <span
                  key={tag}
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    theme === 'dark'
                      ? 'bg-obsidian-surface2 text-obsidian-purple'
                      : 'bg-purple-100 text-purple-700'
                  }`}
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Frontmatter */}
        {Object.keys(frontmatter).length > 0 && (
          <div>
            <div className={`text-xs font-semibold uppercase tracking-wider ${mutedClass} mb-1`}>
              Frontmatter
            </div>
            {Object.entries(frontmatter).map(([key, value]) => (
              <div key={key} className={`rounded p-2 mb-1 ${surfaceClass}`}>
                <div className={`text-xs font-medium ${mutedClass} mb-0.5`}>{key}</div>
                <div className={`text-xs ${textClass}`}>{String(value)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
