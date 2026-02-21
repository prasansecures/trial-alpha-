export interface Note {
  id: string;
  title: string;
  content: string;
  path: string;
  folder: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  frontmatter?: Record<string, unknown>;
}

export interface Folder {
  id: string;
  name: string;
  path: string;
  parentPath: string;
  isExpanded: boolean;
}

export interface Tab {
  id: string;
  noteId: string;
  title: string;
  isDirty: boolean;
}

export interface GraphNode {
  id: string;
  title: string;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
  connections: number;
}

export interface GraphLink {
  source: string | GraphNode;
  target: string | GraphNode;
}

export type PanelView = 'explorer' | 'search' | 'tags' | 'bookmarks';
export type RightPanelView = 'backlinks' | 'graph' | 'outline' | 'properties';
export type EditorMode = 'edit' | 'preview' | 'split';
export type Theme = 'dark' | 'light';

export interface SearchResult {
  noteId: string;
  title: string;
  path: string;
  matches: SearchMatch[];
}

export interface SearchMatch {
  text: string;
  lineNumber: number;
  start: number;
  end: number;
}

export interface Bookmark {
  id: string;
  noteId: string;
  title: string;
  path: string;
  createdAt: number;
}
