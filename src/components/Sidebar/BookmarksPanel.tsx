import { Star, FileText, X } from 'lucide-react';
import { useAppStore } from '../../store';
import { formatDate } from '../../utils/noteUtils';

export function BookmarksPanel() {
  const bookmarks = useAppStore((s) => s.bookmarks);
  const theme = useAppStore((s) => s.theme);
  const openNote = useAppStore((s) => s.openNote);
  const removeBookmark = useAppStore((s) => s.removeBookmark);

  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const textClass = theme === 'dark' ? 'text-obsidian-text' : 'text-gray-900';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-500';

  return (
    <div className="flex flex-col h-full">
      <div className={`px-3 py-2 border-b ${borderClass} flex-shrink-0`}>
        <span className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
          Bookmarks
        </span>
      </div>

      <div className="flex-1 overflow-y-auto py-2 px-2">
        {bookmarks.length === 0 ? (
          <div className={`flex flex-col items-center justify-center py-12 ${mutedClass}`}>
            <Star size={32} style={{ opacity: 0.3 }} />
            <p className="mt-2 text-xs">No bookmarks yet</p>
            <p className="text-xs">Star a note to bookmark it</p>
          </div>
        ) : (
          <div className="space-y-1">
            {bookmarks.map((bookmark) => (
              <div
                key={bookmark.id}
                className={`group flex items-center gap-2 px-2 py-1.5 rounded text-xs cursor-pointer transition-colors ${
                  theme === 'dark'
                    ? 'hover:bg-obsidian-surface text-obsidian-muted hover:text-obsidian-text'
                    : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
                }`}
                onClick={() => openNote(bookmark.noteId)}
              >
                <FileText size={12} className="flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className={`font-medium truncate ${textClass}`}>{bookmark.title}</div>
                  <div className={`text-xs ${mutedClass}`}>{formatDate(bookmark.createdAt)}</div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeBookmark(bookmark.noteId);
                  }}
                  className={`opacity-0 group-hover:opacity-100 p-0.5 rounded ${
                    theme === 'dark' ? 'hover:bg-obsidian-surface2' : 'hover:bg-gray-200'
                  }`}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
