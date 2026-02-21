import { useEffect, useRef, useMemo, useState } from 'react';
import * as d3 from 'd3';
import { useAppStore } from '../../store';
import { extractWikiLinks, findNoteByTitle } from '../../utils/noteUtils';

interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  title: string;
  connections: number;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
}

export function GraphView() {
  const notes = useAppStore((s) => s.notes);
  const activeNoteId = useAppStore((s) => s.activeNoteId);
  const theme = useAppStore((s) => s.theme);
  const openNote = useAppStore((s) => s.openNote);
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 300, height: 400 });

  // Build graph data
  const { nodes, links } = useMemo(() => {
    const nodeMap: Record<string, GraphNode> = {};
    const linkSet = new Set<string>();
    const linkList: GraphLink[] = [];

    Object.values(notes).forEach((note) => {
      nodeMap[note.id] = { id: note.id, title: note.title, connections: 0 };
    });

    Object.values(notes).forEach((note) => {
      const wikiLinks = extractWikiLinks(note.content);
      wikiLinks.forEach((linkTitle) => {
        const targetNote = findNoteByTitle(notes, linkTitle);
        if (targetNote && targetNote.id !== note.id) {
          const linkKey = [note.id, targetNote.id].sort().join('->');
          if (!linkSet.has(linkKey)) {
            linkSet.add(linkKey);
            linkList.push({ source: note.id, target: targetNote.id });
            nodeMap[note.id].connections++;
            nodeMap[targetNote.id].connections++;
          }
        }
      });
    });

    return { nodes: Object.values(nodeMap), links: linkList };
  }, [notes]);

  // Observe container size
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setDimensions({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // D3 force simulation
  useEffect(() => {
    if (!svgRef.current || nodes.length === 0) return;

    const { width, height } = dimensions;
    const isDark = theme === 'dark';

    const getNodeColor = (id: string) => {
      if (id === activeNoteId) return '#cba6f7';
      return isDark ? '#585b70' : '#9ca3af';
    };
    const nodeHoverColor = '#89b4fa';
    const linkColor = isDark ? '#313244' : '#d1d5db';
    const textColor = isDark ? '#a6adc8' : '#6b7280';

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    svg.attr('width', width).attr('height', height);

    const g = svg.append('g');

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        g.attr('transform', event.transform.toString());
      });

    svg.call(zoom);

    // Clone nodes for simulation
    const simNodes: GraphNode[] = nodes.map((n) => ({ ...n }));
    const nodeById = new Map(simNodes.map((n) => [n.id, n]));

    const simLinks: GraphLink[] = links.map((l) => ({
      source: nodeById.get(l.source as string) ?? l.source,
      target: nodeById.get(l.target as string) ?? l.target,
    }));

    const simulation = d3
      .forceSimulation<GraphNode>(simNodes)
      .force('link', d3.forceLink<GraphNode, GraphLink>(simLinks).id((d) => d.id).distance(80))
      .force('charge', d3.forceManyBody().strength(-150))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide(20));

    const link = g
      .append('g')
      .selectAll('line')
      .data(simLinks)
      .enter()
      .append('line')
      .attr('stroke', linkColor)
      .attr('stroke-width', 1.5)
      .attr('stroke-opacity', 0.6);

    const dragBehavior = d3.drag<SVGGElement, GraphNode>()
      .on('start', (event: d3.D3DragEvent<SVGGElement, GraphNode, GraphNode>, d: GraphNode) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event: d3.D3DragEvent<SVGGElement, GraphNode, GraphNode>, d: GraphNode) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event: d3.D3DragEvent<SVGGElement, GraphNode, GraphNode>, d: GraphNode) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    const node = g
      .append('g')
      .selectAll<SVGGElement, GraphNode>('.graph-node')
      .data(simNodes)
      .enter()
      .append('g')
      .attr('class', 'graph-node')
      .style('cursor', 'pointer')
      .call(dragBehavior);

    node
      .append('circle')
      .attr('r', (d: GraphNode) => Math.max(5, 5 + d.connections * 1.5))
      .attr('fill', (d: GraphNode) => getNodeColor(d.id))
      .attr('stroke', isDark ? '#1e1e2e' : '#ffffff')
      .attr('stroke-width', 2)
      .on('mouseover', function (this: SVGCircleElement, _ev: MouseEvent, _d: GraphNode) {
        d3.select<SVGCircleElement, GraphNode>(this).attr('fill', nodeHoverColor);
      })
      .on('mouseout', function (this: SVGCircleElement, _ev: MouseEvent, d: GraphNode) {
        d3.select<SVGCircleElement, GraphNode>(this).attr('fill', getNodeColor(d.id));
      })
      .on('click', (_ev: MouseEvent, d: GraphNode) => {
        openNote(d.id);
      });

    node
      .append('text')
      .text((d: GraphNode) => (d.title.length > 20 ? d.title.slice(0, 20) + '…' : d.title))
      .attr('dx', 8)
      .attr('dy', 4)
      .attr('font-size', 10)
      .attr('fill', textColor)
      .style('pointer-events', 'none');

    simulation.on('tick', () => {
      link
        .attr('x1', (d: GraphLink) => ((d.source as GraphNode).x ?? 0))
        .attr('y1', (d: GraphLink) => ((d.source as GraphNode).y ?? 0))
        .attr('x2', (d: GraphLink) => ((d.target as GraphNode).x ?? 0))
        .attr('y2', (d: GraphLink) => ((d.target as GraphNode).y ?? 0));

      node.attr('transform', (d: GraphNode) => `translate(${d.x ?? 0},${d.y ?? 0})`);
    });

    return () => {
      simulation.stop();
    };
  }, [nodes, links, dimensions, theme, activeNoteId, openNote]);

  const borderClass = theme === 'dark' ? 'border-obsidian-border' : 'border-gray-200';
  const mutedClass = theme === 'dark' ? 'text-obsidian-muted' : 'text-gray-500';
  const bgClass = theme === 'dark' ? 'bg-obsidian-bg' : 'bg-gray-50';

  return (
    <div className="flex flex-col h-full">
      <div className={`px-3 py-2 border-b ${borderClass} flex-shrink-0`}>
        <span className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
          Graph View
        </span>
      </div>
      <div ref={containerRef} className={`flex-1 relative overflow-hidden ${bgClass}`}>
        {nodes.length === 0 ? (
          <div className={`flex flex-col items-center justify-center h-full ${mutedClass}`}>
            <p className="text-xs">No notes to display</p>
          </div>
        ) : (
          <svg ref={svgRef} className="w-full h-full" style={{ cursor: 'grab' }} />
        )}
        <div className={`absolute bottom-2 right-2 text-xs ${mutedClass}`}>
          {nodes.length} notes · {links.length} links
        </div>
      </div>
    </div>
  );
}
