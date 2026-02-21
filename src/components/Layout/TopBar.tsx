import { Sun, Moon, Search, Command, PanelLeft, PanelRight } from 'lucide-react';
import { useAppStore } from '../../store';

export function TopBar() {
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const toggleLeftSidebar = useAppStore((s) => s.toggleLeftSidebar);
  const toggleRightSidebar = useAppStore((s) => s.toggleRightSidebar);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const leftSidebarOpen = useAppStore((s) => s.leftSidebarOpen);
  const rightSidebarOpen = useAppStore((s) => s.rightSidebarOpen);

  const bgClass = theme === 'dark' ? 'bg-obsidian-surface' : 'bg-gray-100';
  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-400';
  const textClass = theme === 'dark' ? 'text-obsidian-text' : 'text-gray-900';

  return (
    <div
      className={`flex items-center justify-between h-10 px-3 border-b ${borderClass} ${bgClass} flex-shrink-0`}
    >
      {/* Left controls */}
      <div className="flex items-center gap-1">
        <button
          onClick={toggleLeftSidebar}
          title={leftSidebarOpen ? 'Hide left sidebar' : 'Show left sidebar'}
          className={`p-1.5 rounded transition-colors ${
            leftSidebarOpen
              ? `${textClass}`
              : `${mutedClass} hover:${textClass}`
          }`}
        >
          <PanelLeft size={16} />
        </button>

        {/* Vault name */}
        <span className={`text-xs font-semibold ml-2 ${textClass}`}>
          My Vault
        </span>
      </div>

      {/* Center — search trigger */}
      <button
        onClick={() => {
          setCommandPaletteOpen(true);
        }}
        className={`flex items-center gap-2 text-xs ${mutedClass} hover:${textClass} px-3 py-1 rounded border ${borderClass} ${
          theme === 'dark' ? 'bg-obsidian-bg' : 'bg-white'
        } transition-colors`}
      >
        <Search size={12} />
        <span>Search or open command…</span>
        <kbd className={`ml-2 text-xs ${mutedClass}`}>⌘P</kbd>
      </button>

      {/* Right controls */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => setCommandPaletteOpen(true)}
          title="Command palette (Ctrl+P)"
          className={`p-1.5 rounded transition-colors ${mutedClass} hover:${textClass}`}
        >
          <Command size={16} />
        </button>
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className={`p-1.5 rounded transition-colors ${mutedClass} hover:${textClass}`}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <button
          onClick={toggleRightSidebar}
          title={rightSidebarOpen ? 'Hide right sidebar' : 'Show right sidebar'}
          className={`p-1.5 rounded transition-colors ${
            rightSidebarOpen
              ? `${textClass}`
              : `${mutedClass} hover:${textClass}`
          }`}
        >
          <PanelRight size={16} />
        </button>
      </div>
    </div>
  );
}
