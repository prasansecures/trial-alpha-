import { Files, Search, Tag, Star, ChevronLeft } from 'lucide-react';
import { useAppStore } from '../../store';
import { FileExplorer } from './FileExplorer';
import { SearchPanel } from './SearchPanel';
import { TagsPanel } from './TagsPanel';
import { BookmarksPanel } from './BookmarksPanel';
import { WalletConnect } from '../Wallet/WalletConnect';
import type { PanelView } from '../../types';

const PANEL_ICONS: { view: PanelView; icon: React.ReactNode; label: string }[] = [
  { view: 'explorer', icon: <Files size={18} />, label: 'Files' },
  { view: 'search', icon: <Search size={18} />, label: 'Search' },
  { view: 'tags', icon: <Tag size={18} />, label: 'Tags' },
  { view: 'bookmarks', icon: <Star size={18} />, label: 'Bookmarks' },
];

export function LeftSidebar() {
  const theme = useAppStore((s) => s.theme);
  const leftPanelView = useAppStore((s) => s.leftPanelView);
  const leftSidebarOpen = useAppStore((s) => s.leftSidebarOpen);
  const setLeftPanelView = useAppStore((s) => s.setLeftPanelView);
  const toggleLeftSidebar = useAppStore((s) => s.toggleLeftSidebar);

  const bgClass = theme === 'dark' ? 'bg-obsidian-surface' : 'bg-gray-50';
  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-400';
  const activeClass = theme === 'dark' ? 'text-obsidian-purple bg-obsidian-surface2' : 'text-purple-600 bg-purple-50';

  return (
    <div className={`flex h-full ${bgClass} border-r ${borderClass}`}>
      {/* Icon rail */}
      <div className={`flex flex-col items-center py-2 gap-1 border-r ${borderClass} w-12 flex-shrink-0`}>
        {PANEL_ICONS.map(({ view, icon, label }) => (
          <button
            key={view}
            onClick={() => {
              if (leftPanelView === view && leftSidebarOpen) {
                toggleLeftSidebar();
              } else {
                setLeftPanelView(view);
                if (!leftSidebarOpen) toggleLeftSidebar();
              }
            }}
            title={label}
            className={`p-2 rounded transition-colors ${
              leftSidebarOpen && leftPanelView === view ? activeClass : `${mutedClass} hover:text-obsidian-text`
            }`}
          >
            {icon}
          </button>
        ))}
        <div className="flex-1" />
        {leftSidebarOpen && (
          <button
            onClick={toggleLeftSidebar}
            title="Collapse sidebar"
            className={`p-2 rounded transition-colors ${mutedClass} hover:text-obsidian-text`}
          >
            <ChevronLeft size={16} />
          </button>
        )}
      </div>

      {/* Panel content + Wallet */}
      {leftSidebarOpen && (
        <div className="flex-1 min-w-0 overflow-hidden flex flex-col">
          <div className="flex-1 min-h-0 overflow-hidden">
            {leftPanelView === 'explorer' && <FileExplorer />}
            {leftPanelView === 'search' && <SearchPanel />}
            {leftPanelView === 'tags' && <TagsPanel />}
            {leftPanelView === 'bookmarks' && <BookmarksPanel />}
          </div>
          {/* Wallet connect at the bottom of sidebar */}
          <WalletConnect />
        </div>
      )}
    </div>
  );
}
