import { useEffect, useRef, useCallback } from 'react';
import { useAppStore } from './store';
import { TopBar } from './components/Layout/TopBar';
import { LeftSidebar } from './components/Sidebar/LeftSidebar';
import { EditorPane } from './components/Editor/EditorPane';
import { RightSidebar } from './components/RightPanel/RightSidebar';
import { CommandPalette } from './components/CommandPalette/CommandPalette';

function App() {
  const theme = useAppStore((s) => s.theme);
  const leftSidebarOpen = useAppStore((s) => s.leftSidebarOpen);
  const rightSidebarOpen = useAppStore((s) => s.rightSidebarOpen);
  const leftSidebarWidth = useAppStore((s) => s.leftSidebarWidth);
  const rightSidebarWidth = useAppStore((s) => s.rightSidebarWidth);
  const setLeftSidebarWidth = useAppStore((s) => s.setLeftSidebarWidth);
  const setRightSidebarWidth = useAppStore((s) => s.setRightSidebarWidth);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const createNote = useAppStore((s) => s.createNote);
  const openNote = useAppStore((s) => s.openNote);
  const setLeftPanelView = useAppStore((s) => s.setLeftPanelView);
  const toggleLeftSidebar = useAppStore((s) => s.toggleLeftSidebar);

  const leftDragRef = useRef<{ dragging: boolean; startX: number; startWidth: number }>({
    dragging: false,
    startX: 0,
    startWidth: 0,
  });
  const rightDragRef = useRef<{ dragging: boolean; startX: number; startWidth: number }>({
    dragging: false,
    startX: 0,
    startWidth: 0,
  });

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey;

      if (isCtrl && e.key === 'p') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }

      if (isCtrl && e.key === 'n') {
        e.preventDefault();
        const note = createNote();
        openNote(note.id);
      }

      if (isCtrl && e.key === 'f') {
        e.preventDefault();
        setLeftPanelView('search');
        if (!useAppStore.getState().leftSidebarOpen) {
          toggleLeftSidebar();
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setCommandPaletteOpen, createNote, openNote, setLeftPanelView, toggleLeftSidebar]);

  // Resize handlers
  const startLeftDrag = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      leftDragRef.current = { dragging: true, startX: e.clientX, startWidth: leftSidebarWidth };
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';

      const onMove = (ev: MouseEvent) => {
        if (!leftDragRef.current.dragging) return;
        const delta = ev.clientX - leftDragRef.current.startX;
        const newWidth = Math.max(180, Math.min(500, leftDragRef.current.startWidth + delta));
        setLeftSidebarWidth(newWidth);
      };

      const onUp = () => {
        leftDragRef.current.dragging = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [leftSidebarWidth, setLeftSidebarWidth]
  );

  const startRightDrag = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      rightDragRef.current = { dragging: true, startX: e.clientX, startWidth: rightSidebarWidth };
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';

      const onMove = (ev: MouseEvent) => {
        if (!rightDragRef.current.dragging) return;
        const delta = ev.clientX - rightDragRef.current.startX;
        const newWidth = Math.max(200, Math.min(500, rightDragRef.current.startWidth - delta));
        setRightSidebarWidth(newWidth);
      };

      const onUp = () => {
        rightDragRef.current.dragging = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [rightSidebarWidth, setRightSidebarWidth]
  );

  return (
    <div className={`${theme} h-screen w-screen flex flex-col overflow-hidden`}>
      {/* Top bar */}
      <TopBar />

      {/* Main content */}
      <div className="flex flex-1 min-h-0">
        {/* Left sidebar */}
        {leftSidebarOpen && (
          <>
            <div style={{ width: leftSidebarWidth, flexShrink: 0 }} className="overflow-hidden">
              <LeftSidebar />
            </div>
            {/* Left resize handle */}
            <div
              className="resize-handle flex-shrink-0"
              onMouseDown={startLeftDrag}
              title="Drag to resize"
            />
          </>
        )}

        {/* Editor pane */}
        <div className="flex-1 min-w-0 flex">
          <EditorPane />
        </div>

        {/* Right resize handle */}
        {rightSidebarOpen && (
          <>
            <div
              className="resize-handle flex-shrink-0"
              onMouseDown={startRightDrag}
              title="Drag to resize"
            />
            {/* Right sidebar */}
            <div style={{ width: rightSidebarWidth, flexShrink: 0 }} className="overflow-hidden">
              <RightSidebar />
            </div>
          </>
        )}
      </div>

      {/* Command palette overlay */}
      <CommandPalette />
    </div>
  );
}

export default App;
