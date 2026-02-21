import { useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAppStore } from '../../store';
import { findNoteByTitle } from '../../utils/noteUtils';

interface MarkdownPreviewProps {
  content: string;
}

// Process content to replace wiki links before rendering
function processContent(content: string, notes: Record<string, import('../../types').Note>): string {
  // Replace [[title|alias]] and [[title]]
  return content.replace(/\[\[([^\]]+)\]\]/g, (_, linkText) => {
    const [title, alias] = linkText.split('|');
    const note = findNoteByTitle(notes, title.trim());
    const displayText = alias ? alias.trim() : title.trim();
    if (note) {
      return `[${displayText}](#wiki-link:${note.id})`;
    }
    return `[~~${displayText}~~](#wiki-link-missing)`;
  });
}

export function MarkdownPreview({ content }: MarkdownPreviewProps) {
  const notes = useAppStore((s) => s.notes);
  const openNote = useAppStore((s) => s.openNote);
  const theme = useAppStore((s) => s.theme);

  const processedContent = processContent(content, notes);

  const handleLinkClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      const href = e.currentTarget.getAttribute('href') || '';
      if (href.startsWith('#wiki-link:')) {
        e.preventDefault();
        const noteId = href.replace('#wiki-link:', '');
        openNote(noteId);
      } else if (href === '#wiki-link-missing') {
        e.preventDefault();
      }
    },
    [openNote]
  );

  return (
    <div
      className={`h-full overflow-auto px-8 py-6 ${
        theme === 'dark' ? 'bg-obsidian-bg' : 'bg-white'
      }`}
    >
      <div
        className={`prose max-w-3xl mx-auto ${
          theme === 'dark' ? 'prose-invert' : ''
        }`}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ href, children, ...props }) => {
              const isWikiLink = href?.startsWith('#wiki-link');
              const isMissing = href === '#wiki-link-missing';
              return (
                <a
                  href={href}
                  onClick={handleLinkClick}
                  className={
                    isWikiLink
                      ? isMissing
                        ? 'wiki-link wiki-link-missing'
                        : 'wiki-link'
                      : ''
                  }
                  {...props}
                >
                  {children}
                </a>
              );
            },
            // Render task list items
            li: ({ children, ...props }) => {
              return (
                <li {...props} className="my-1">
                  {children}
                </li>
              );
            },
            // Code blocks
            code: ({ children, className, ...props }) => {
              const isInline = !className;
              if (isInline) {
                return (
                  <code
                    className={`px-1.5 py-0.5 rounded text-sm ${
                      theme === 'dark'
                        ? 'bg-obsidian-surface text-obsidian-red'
                        : 'bg-gray-100 text-red-600'
                    }`}
                    {...props}
                  >
                    {children}
                  </code>
                );
              }
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            },
            // Tables
            table: ({ children, ...props }) => (
              <div className="overflow-x-auto my-4">
                <table
                  className={`min-w-full border-collapse ${
                    theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200'
                  }`}
                  {...props}
                >
                  {children}
                </table>
              </div>
            ),
            th: ({ children, ...props }) => (
              <th
                className={`px-4 py-2 text-left border font-semibold ${
                  theme === 'dark'
                    ? 'border-obsidian-border bg-obsidian-surface text-obsidian-text'
                    : 'border-gray-200 bg-gray-50 text-gray-900'
                }`}
                {...props}
              >
                {children}
              </th>
            ),
            td: ({ children, ...props }) => (
              <td
                className={`px-4 py-2 border ${
                  theme === 'dark'
                    ? 'border-obsidian-border text-obsidian-muted'
                    : 'border-gray-200 text-gray-700'
                }`}
                {...props}
              >
                {children}
              </td>
            ),
            blockquote: ({ children, ...props }) => (
              <blockquote
                className={`border-l-4 pl-4 my-4 italic ${
                  theme === 'dark'
                    ? 'border-obsidian-purple text-obsidian-muted'
                    : 'border-purple-400 text-gray-600'
                }`}
                {...props}
              >
                {children}
              </blockquote>
            ),
          }}
        >
          {processedContent}
        </ReactMarkdown>
      </div>
    </div>
  );
}
