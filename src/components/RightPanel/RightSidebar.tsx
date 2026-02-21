import { Link2, GitGraph, List, Info, ChevronRight } from 'lucide-react';
import { useAppStore } from '../../store';
import { BacklinksPanel } from './BacklinksPanel';
import { GraphView } from './GraphView';
import { OutlinePanel } from './OutlinePanel';
import { PropertiesPanel } from './PropertiesPanel';
import type { RightPanelView } from '../../types';

const PANEL_ICONS: { view: RightPanelView; icon: React.ReactNode; label: string }[] = [
  { view: 'backlinks', icon: <Link2 size={18} />, label: 'Backlinks' },
  { view: 'graph', icon: <GitGraph size={18} />, label: 'Graph' },
  { view: 'outline', icon: <List size={18} />, label: 'Outline' },
  { view: 'properties', icon: <Info size={18} />, label: 'Properties' },
];

export function RightSidebar() {
  const theme = useAppStore((s) => s.theme);
  const rightPanelView = useAppStore((s) => s.rightPanelView);
  const rightSidebarOpen = useAppStore((s) => s.rightSidebarOpen);
  const setRightPanelView = useAppStore((s) => s.setRightPanelView);
  const toggleRightSidebar = useAppStore((s) => s.toggleRightSidebar);

  const bgClass = theme === 'dark' ? 'bg-obsidian-surface' : 'bg-gray-50';
  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-400';
  const activeClass = theme === 'dark' ? 'text-obsidian-purple bg-obsidian-surface2' : 'text-purple-600 bg-purple-50';

  return (
    <div className={`flex h-full flex-row-reverse ${bgClass} border-l ${borderClass}`}>
      {/* Icon rail */}
      <div className={`flex flex-col items-center py-2 gap-1 border-l ${borderClass} w-12 flex-shrink-0`}>
        {rightSidebarOpen && (
          <button
            onClick={toggleRightSidebar}
            title="Collapse sidebar"
            className={`p-2 rounded transition-colors ${mutedClass} hover:text-obsidian-text`}
          >
            <ChevronRight size={16} />
          </button>
        )}
        {PANEL_ICONS.map(({ view, icon, label }) => (
          <button
            key={view}
            onClick={() => {
              if (rightPanelView === view && rightSidebarOpen) {
                toggleRightSidebar();
              } else {
                setRightPanelView(view);
                if (!rightSidebarOpen) toggleRightSidebar();
              }
            }}
            title={label}
            className={`p-2 rounded transition-colors ${
              rightSidebarOpen && rightPanelView === view ? activeClass : `${mutedClass} hover:text-obsidian-text`
            }`}
          >
            {icon}
          </button>
        ))}
      </div>

      {/* Panel content */}
      {rightSidebarOpen && (
        <div className="flex-1 min-w-0 overflow-hidden">
          {rightPanelView === 'backlinks' && <BacklinksPanel />}
          {rightPanelView === 'graph' && <GraphView />}
          {rightPanelView === 'outline' && <OutlinePanel />}
          {rightPanelView === 'properties' && <PropertiesPanel />}
        </div>
      )}
    </div>
  );
}
