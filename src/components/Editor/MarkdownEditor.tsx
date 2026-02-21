import { useEffect, useRef, useCallback } from 'react';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLineGutter,
  highlightSpecialChars,
  drawSelection,
  dropCursor,
  rectangularSelection,
  crosshairCursor,
  highlightActiveLine,
} from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import type { Extension } from '@codemirror/state';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import {
  autocompletion,
  completionKeymap,
  closeBrackets,
  closeBracketsKeymap,
} from '@codemirror/autocomplete';
import {
  foldGutter,
  indentOnInput,
  syntaxHighlighting,
  defaultHighlightStyle,
  bracketMatching,
  foldKeymap,
} from '@codemirror/language';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { languages } from '@codemirror/language-data';
import { useAppStore } from '../../store';
import { extractTags } from '../../utils/noteUtils';

interface MarkdownEditorProps {
  noteId: string;
  value: string;
  onChange: (value: string) => void;
}

const lightTheme = EditorView.theme({
  '&': {
    color: '#333',
    backgroundColor: '#fafafa',
    height: '100%',
  },
  '.cm-content': {
    caretColor: '#7c3aed',
    fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
    fontSize: '14px',
    lineHeight: '1.7',
    padding: '16px 24px',
  },
  '.cm-gutters': {
    backgroundColor: '#f5f5f5',
    color: '#999',
    border: 'none',
    borderRight: '1px solid #e0e0e0',
  },
  '.cm-cursor': { borderLeftColor: '#7c3aed' },
  '.cm-selectionBackground': { backgroundColor: 'rgba(124, 58, 237, 0.15)' },
  '.cm-activeLine': { backgroundColor: '#f0f0f0' },
  '.cm-activeLineGutter': { backgroundColor: '#ebebeb' },
  '.cm-lineNumbers': { minWidth: '40px' },
  '.cm-line': { paddingLeft: '4px', paddingRight: '4px' },
  '&.cm-focused': { outline: 'none' },
}, { dark: false });

const darkTheme = EditorView.theme({
  '&': {
    color: '#cdd6f4',
    backgroundColor: '#1e1e2e',
    height: '100%',
  },
  '.cm-content': {
    caretColor: '#cba6f7',
    fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
    fontSize: '14px',
    lineHeight: '1.7',
    padding: '16px 24px',
  },
  '.cm-gutters': {
    backgroundColor: '#1e1e2e',
    color: '#585b70',
    border: 'none',
    borderRight: '1px solid #313244',
  },
  '.cm-cursor': { borderLeftColor: '#cba6f7' },
  '.cm-selectionBackground': { backgroundColor: 'rgba(203, 166, 247, 0.2)' },
  '.cm-activeLine': { backgroundColor: '#313244' },
  '.cm-activeLineGutter': { backgroundColor: '#313244' },
  '&.cm-focused': { outline: 'none' },
  '.cm-matchingBracket': { backgroundColor: 'rgba(203, 166, 247, 0.3)', outline: 'none' },
}, { dark: true });

const markdownHighlight = syntaxHighlighting(defaultHighlightStyle, { fallback: true });

function buildExtensions(theme: 'dark' | 'light', onChange: (value: string) => void): Extension[] {
  return [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    history(),
    foldGutter(),
    drawSelection(),
    dropCursor(),
    EditorState.allowMultipleSelections.of(true),
    indentOnInput(),
    markdownHighlight,
    bracketMatching(),
    closeBrackets(),
    autocompletion(),
    rectangularSelection(),
    crosshairCursor(),
    highlightActiveLine(),
    highlightSelectionMatches(),
    keymap.of([
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...searchKeymap,
      ...historyKeymap,
      ...foldKeymap,
      ...completionKeymap,
      indentWithTab,
    ]),
    markdown({
      base: markdownLanguage,
      codeLanguages: languages,
    }),
    theme === 'dark' ? darkTheme : lightTheme,
    EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onChange(update.state.doc.toString());
      }
    }),
    EditorView.lineWrapping,
  ];
}

export function MarkdownEditor({ noteId, value, onChange }: MarkdownEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const theme = useAppStore((s) => s.theme);
  const updateNote = useAppStore((s) => s.updateNote);

  const handleChange = useCallback(
    (newValue: string) => {
      onChange(newValue);
      const tags = extractTags(newValue);
      updateNote(noteId, { content: newValue, tags });
    },
    [onChange, updateNote, noteId]
  );

  // Initialize editor
  useEffect(() => {
    if (!editorRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: buildExtensions(theme, handleChange),
    });

    const view = new EditorView({
      state,
      parent: editorRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Update content when noteId changes (switching notes)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [noteId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update theme
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const currentDoc = view.state.doc.toString();
    view.setState(
      EditorState.create({
        doc: currentDoc,
        extensions: buildExtensions(theme, handleChange),
      })
    );
  }, [theme]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={editorRef}
      className="h-full overflow-auto"
      style={{ minHeight: 0 }}
    />
  );
}
