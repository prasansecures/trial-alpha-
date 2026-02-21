import type { Note, SearchResult, SearchMatch } from '../types';

// Extract wiki links from content
export function extractWikiLinks(content: string): string[] {
  const regex = /\[\[([^\]]+)\]\]/g;
  const links: string[] = [];
  let match;
  while ((match = regex.exec(content)) !== null) {
    links.push(match[1].split('|')[0].trim());
  }
  return [...new Set(links)];
}

// Extract tags from content
export function extractTags(content: string): string[] {
  const regex = /#([a-zA-Z][a-zA-Z0-9_-]*)/g;
  const tags: string[] = [];
  let match;
  while ((match = regex.exec(content)) !== null) {
    tags.push(match[1]);
  }
  return [...new Set(tags)];
}

// Extract outline (headings) from content
export function extractOutline(content: string): { level: number; text: string; line: number }[] {
  const lines = content.split('\n');
  const outline: { level: number; text: string; line: number }[] = [];
  lines.forEach((line, index) => {
    const m = line.match(/^(#{1,6})\s+(.+)/);
    if (m) {
      outline.push({ level: m[1].length, text: m[2], line: index });
    }
  });
  return outline;
}

// Extract frontmatter from content
export function extractFrontmatter(content: string): { frontmatter: Record<string, unknown>; body: string } {
  const m = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return { frontmatter: {}, body: content };
  try {
    const frontmatter: Record<string, unknown> = {};
    m[1].split('\n').forEach((line) => {
      const [key, ...vals] = line.split(':');
      if (key && vals.length) {
        frontmatter[key.trim()] = vals.join(':').trim();
      }
    });
    return { frontmatter, body: m[2] };
  } catch {
    return { frontmatter: {}, body: content };
  }
}

// Search notes
export function searchNotes(notes: Record<string, Note>, query: string): SearchResult[] {
  if (!query.trim()) return [];
  const q = query.toLowerCase();
  const results: SearchResult[] = [];

  Object.values(notes).forEach((note) => {
    const matches: SearchMatch[] = [];
    const lines = note.content.split('\n');

    if (note.title.toLowerCase().includes(q)) {
      matches.push({ text: note.title, lineNumber: 0, start: 0, end: note.title.length });
    }

    lines.forEach((line, lineNumber) => {
      const lowerLine = line.toLowerCase();
      let idx = lowerLine.indexOf(q);
      while (idx !== -1) {
        matches.push({ text: line, lineNumber: lineNumber + 1, start: idx, end: idx + q.length });
        idx = lowerLine.indexOf(q, idx + 1);
      }
    });

    if (matches.length > 0) {
      results.push({ noteId: note.id, title: note.title, path: note.path, matches });
    }
  });

  return results.sort((a, b) => b.matches.length - a.matches.length);
}

// Find backlinks for a note
export function findBacklinks(notes: Record<string, Note>, noteId: string): Note[] {
  const note = notes[noteId];
  if (!note) return [];
  const backlinks: Note[] = [];
  Object.values(notes).forEach((n) => {
    if (n.id === noteId) return;
    const links = extractWikiLinks(n.content);
    if (links.some((l) => l.toLowerCase() === note.title.toLowerCase())) {
      backlinks.push(n);
    }
  });
  return backlinks;
}

// Find note by title (for wiki links)
export function findNoteByTitle(notes: Record<string, Note>, title: string): Note | null {
  return Object.values(notes).find(
    (n) => n.title.toLowerCase() === title.toLowerCase()
  ) || null;
}

// Get all unique tags from all notes
export function getAllTags(notes: Record<string, Note>): { tag: string; count: number }[] {
  const tagCounts: Record<string, number> = {};
  Object.values(notes).forEach((note) => {
    note.tags.forEach((tag) => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });
  return Object.entries(tagCounts)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
}

// Format date
export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffDays === 0) {
    return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } else if (diffDays === 1) {
    return `Yesterday at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else {
    return date.toLocaleDateString();
  }
}

// Word count
export function wordCount(content: string): number {
  return content.trim().split(/\s+/).filter((w) => w.length > 0).length;
}

// Character count
export function charCount(content: string): number {
  return content.length;
}

// Reading time (words per minute)
export function readingTime(content: string): string {
  const words = wordCount(content);
  const minutes = Math.ceil(words / 200);
  return minutes === 1 ? '1 min read' : `${minutes} min read`;
}
