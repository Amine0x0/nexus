import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ForceGraph2D, {
  type ForceGraphMethods,
  type LinkObject,
  type NodeObject,
} from 'react-force-graph-2d';
import { Network } from 'lucide-react';
import type { FileNode } from './NoteBrowser';

interface NoteGraphProps {
  nodes: FileNode[];
  activeNoteId: string | null;
  onSelectNote: (id: string) => void;
}

type GraphNode = {
  id: string;
  name: string;
  type: FileNode['type'];
};

type GraphLink = {
  source: string;
  target: string;
};

type GraphData = {
  nodes: GraphNode[];
  links: GraphLink[];
};

function normalizeNoteName(name: string) {
  return name.replace(/\.md$/i, '').trim().toLowerCase();
}

function buildGraph(items: FileNode[]): GraphData {
  const notes = items.filter((item) => item.type === 'note');
  const byName = new Map(notes.map((note) => [normalizeNoteName(note.name), note.id]));
  const links: GraphLink[] = [];

  items.forEach((item) => {
    if (item.type === 'folder' && item.parentId) {
      links.push({ source: item.id, target: item.parentId });
    }
    if (item.type !== 'note') return;
    if (item.parentId) {
      links.push({ source: item.id, target: item.parentId });
    }

    const note = item;
    const content = note.content ?? '';
    const references = content.match(/\[\[([^\]]+)\]\]/g) ?? [];

    references.forEach((reference) => {
      const targetName = reference.slice(2, -2).split('|')[0];
      const targetId = byName.get(normalizeNoteName(targetName));
      if (targetId && targetId !== note.id) {
        const link = { source: note.id, target: targetId };
        const exists = links.some(
          (existing) =>
            (existing.source === link.source && existing.target === link.target) ||
            (existing.source === link.target && existing.target === link.source),
        );
        if (!exists) links.push(link);
      }
    });
  });

  return {
    nodes: items.map(({ id, name, type }) => ({ id, name, type })),
    links,
  };
}

function sameGraph(left: GraphData, right: GraphData) {
  return (
    left.nodes.length === right.nodes.length &&
    left.nodes.every((node, index) => {
      const other = right.nodes[index];
      return node.id === other.id && node.name === other.name && node.type === other.type;
    }) &&
    left.links.length === right.links.length &&
    left.links.every((link, index) => {
      const other = right.links[index];
      return link.source === other.source && link.target === other.target;
    })
  );
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function NoteGraph({ nodes, activeNoteId, onSelectNote }: NoteGraphProps) {
  const { t } = useTranslation();
  const themeColors = useMemo(() => {
    const styles = getComputedStyle(document.documentElement);
    return {
      background: styles.getPropertyValue('--color-surface-container-lowest').trim(),
      primary: styles.getPropertyValue('--color-primary').trim(),
      active: styles.getPropertyValue('--color-secondary').trim(),
      text: styles.getPropertyValue('--color-on-surface-variant').trim(),
      link: styles.getPropertyValue('--color-outline-variant').trim(),
    };
  }, []);
  const notes = useMemo(() => nodes.filter((node) => node.type === 'note'), [nodes]);
  const graphContainerRef = useRef<HTMLDivElement>(null);
  const [graphSize, setGraphSize] = useState({ width: 0, height: 0 });
  const structuralDeps = useMemo(() => {
    return nodes.map(n => `${n.id}:${n.name}:${n.parentId}:${n.type}:${n.content?.match(/\[\[([^\]]+)\]\]/g)?.join(',') || ''}`).join('|');
  }, [nodes]);
  const candidateGraph = useMemo(() => buildGraph(nodes), [structuralDeps]);
  const [graph, setGraph] = useState<GraphData>(() => candidateGraph);


  useEffect(() => {
    setGraph((currentGraph) =>
      sameGraph(currentGraph, candidateGraph) ? currentGraph : candidateGraph,
    );
  }, [candidateGraph]);

  const graphRef = useRef<
    ForceGraphMethods<NodeObject<GraphNode>, LinkObject<GraphNode, GraphLink>> | undefined
  >(undefined);
  const pendingFitRef = useRef(true);

  useEffect(() => {
    pendingFitRef.current = true;
  }, [graph]);

  useEffect(() => {
    const container = graphContainerRef.current;
    if (!container) return;

    const updateSize = () => {
      const { width, height } = container.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setGraphSize({ width: Math.floor(width), height: Math.floor(height) });
      }
    };

    updateSize();
    const frame = requestAnimationFrame(updateSize);
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [nodes.length]);

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-outline bg-bg-surface p-3 text-on-surface">
      <header className="flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-2">
          <Network size={14} className="text-secondary" />
          <span className="font-mono text-xs uppercase tracking-wider text-text-muted">{t('notes.graph.title', 'Note graph')}</span>
        </div>
        <span className="font-mono text-[10px] text-text-muted">
          {t(notes.length === 1 ? 'notes.graph.notesCount_one' : 'notes.graph.notesCount_other', { count: notes.length, defaultValue: `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}` })}
        </span>
      </header>

      {notes.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-3 text-center text-[11px] leading-relaxed text-text-muted">
          {t('notes.graph.empty', 'Create a note to start your workspace graph.')}
        </div>
      ) : (
        <>
          <div ref={graphContainerRef} className="relative mt-2 min-h-0 flex-1 overflow-hidden rounded-lg bg-surface-container-lowest">
            {graphSize.width > 0 && graphSize.height > 0 && (
              <ForceGraph2D
                ref={graphRef}
                width={graphSize.width}
                height={graphSize.height}
                maxZoom={2}
                graphData={graph}
                backgroundColor={themeColors.background}
                enableNodeDrag
                nodeLabel={(node: GraphNode) => escapeHtml(node.name ?? '')}
                nodeRelSize={5}
                nodeColor={(node: GraphNode) => {
                  if (node.id === activeNoteId) return themeColors.active;
                  return node.type === 'folder' ? themeColors.primary : themeColors.text;
                }}
                nodeCanvasObject={(node, context, globalScale) => {
                  const label = node.name;
                  const fontSize = Math.max(8 / globalScale, 3);
                  const radius = node.type === 'folder' ? 5 : 4;
                  context.beginPath();
                  context.arc(node.x ?? 0, node.y ?? 0, radius, 0, 2 * Math.PI);
                  context.fillStyle = node.id === activeNoteId
                    ? themeColors.active
                    : node.type === 'folder'
                      ? themeColors.primary
                      : themeColors.text;
                  context.fill();
                  context.font = `${fontSize}px sans-serif`;
                  context.textAlign = 'center';
                  context.textBaseline = 'top';
                  context.fillStyle = themeColors.text;
                  context.fillText(label, node.x ?? 0, (node.y ?? 0) + radius + 2);
                }}
                linkColor={() => themeColors.link}
                linkWidth={1}
                onNodeClick={(node: GraphNode) => {
                  if (node.type === 'note') onSelectNote(node.id);
                }}
                onEngineStop={() => {
                  if (!pendingFitRef.current) return;
                  pendingFitRef.current = false;
                  if (graph.nodes.length > 1) {
                    graphRef.current?.zoomToFit(400, 20);
                  }
                }}
              />
            )}
          </div>
          <p className="shrink-0 truncate font-mono text-[10px] text-text-muted">
            {t('notes.graph.hint', 'Drag nodes · Link notes with [[Note Name]]')}
          </p>
        </>
      )}
    </section>
  );
}
