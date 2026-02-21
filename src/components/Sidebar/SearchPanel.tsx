import { useState, useMemo } from 'react';
import { Search, X, FileText } from 'lucide-react';
import { useAppStore } from '../../store';
import { searchNotes } from '../../utils/noteUtils';

export function SearchPanel() {
  const notes = useAppStore((s) => s.notes);
  const theme = useAppStore((s) => s.theme);
  const openNote = useAppStore((s) => s.openNote);
  const [query, setQuery] = useState('');

  const results = useMemo(() => searchNotes(notes, query), [notes, query]);

  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const textClass = theme === 'dark' ? 'text-obsidian-text' : 'text-gray-900';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-500';
  const surfaceClass = theme === 'dark' ? 'bg-obsidian-surface' : 'bg-gray-100';
  const inputClass = theme === 'dark'
    ? 'bg-obsidian-surface2 border-obsidian-border text-obsidian-text placeholder-obsidian-muted'
    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400';

  const highlightMatch = (text: string, start: number, end: number) => {
    const before = text.slice(0, start);
    const match = text.slice(start, end);
    const after = text.slice(end);
    return (
      <>
        {before}
        <mark className={`rounded px-0.5 ${theme === 'dark' ? 'bg-obsidian-yellow text-black' : 'bg-yellow-200 text-gray-900'}`}>
          {match}
        </mark>
        {after}
      </>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className={`px-3 py-2 border-b ${borderClass} flex-shrink-0`}>
        <span className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
          Search
        </span>
      </div>

      {/* Search input */}
      <div className={`px-3 py-2 border-b ${borderClass} flex-shrink-0`}>
        <div className="relative">
          <Search size={14} className={`absolute left-2 top-1/2 -translate-y-1/2 ${mutedClass}`} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes..."
            className={`w-full text-xs border rounded pl-7 pr-7 py-1.5 ${inputClass}`}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className={`absolute right-2 top-1/2 -translate-y-1/2 ${mutedClass} hover:${textClass}`}
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        {query && (
          <div className={`px-3 py-1 text-xs ${mutedClass} border-b ${borderClass}`}>
            {results.length} {results.length === 1 ? 'result' : 'results'}
          </div>
        )}

        {results.map((result) => (
          <div key={result.noteId} className={`border-b ${borderClass}`}>
            <button
              onClick={() => openNote(result.noteId)}
              className={`w-full text-left px-3 py-2 hover:${surfaceClass} transition-colors`}
            >
              <div className={`flex items-center gap-2 mb-1`}>
                <FileText size={12} className="flex-shrink-0 text-obsidian-purple" />
                <span className={`text-xs font-medium ${textClass}`}>{result.title}</span>
              </div>
              <div className="space-y-0.5">
                {result.matches.slice(0, 3).map((match, idx) => (
                  <div key={idx} className={`text-xs ${mutedClass} pl-4 truncate`}>
                    <span className={`mr-1 ${theme === 'dark' ? 'text-obsidian-border' : 'text-gray-300'}`}>
                      {match.lineNumber}:
                    </span>
                    {highlightMatch(
                      match.text.trim().slice(0, 80),
                      Math.max(0, match.start - match.text.indexOf(match.text.trim())),
                      Math.max(0, match.end - match.text.indexOf(match.text.trim()))
                    )}
                  </div>
                ))}
                {result.matches.length > 3 && (
                  <div className={`text-xs ${mutedClass} pl-4`}>
                    +{result.matches.length - 3} more matches
                  </div>
                )}
              </div>
            </button>
          </div>
        ))}

        {query && results.length === 0 && (
          <div className={`flex flex-col items-center justify-center py-12 ${mutedClass}`}>
            <Search size={32} style={{ opacity: 0.3 }} />
            <p className="mt-2 text-xs">No results for "{query}"</p>
          </div>
        )}

        {!query && (
          <div className={`flex flex-col items-center justify-center py-12 ${mutedClass}`}>
            <Search size={32} style={{ opacity: 0.3 }} />
            <p className="mt-2 text-xs">Type to search notes</p>
          </div>
        )}
      </div>
    </div>
  );
}
