import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Background,
  BackgroundVariant,
  BaseEdge,
  EdgeLabelRenderer,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  getSmoothStepPath,
  useReactFlow,
  useNodesState,
} from '@xyflow/react';
import type { Edge, EdgeProps, Node, NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { BookOpen, Check, Clock3, LoaderCircle, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { getAiDailyUsage } from '../../../api/study/AiCopilotApi';
import type { AiDailyUsage } from '../../../api/study/AiCopilotApi';
import { getNotes } from '../../../api/study/NotesApi';
import {
  createCustomRoadmap,
  deleteRoadmap,
  generateStudyRoadmap,
  getRoadmap,
  getRoadmaps,
  updateRoadmap,
} from '../../../api/study/RoadmapApi';
import type { RoadmapContent, RoadmapSummary, StudyRoadmap } from '../../../api/study/RoadmapApi';
import type { FileNode } from '../notesPage/components/NoteBrowser';
import { useAuth } from '../../../context/auth/AuthContext';

type RoadmapNodeData = {
  kind: 'goal' | 'step';
  title: string;
  objective?: string;
  duration?: string;
  tasks?: string[];
  onUpdate: (patch: RoadmapNodePatch) => void;
  onDelete?: () => void;
  onAddAfter?: () => void;
  autoEdit?: boolean;
};

type RoadmapNodePatch = {
  title?: string;
  objective?: string;
  duration?: string;
  tasks?: string[];
};

type RoadmapFlowNode = Node<RoadmapNodeData, 'roadmap'>;
type RoadmapFlowEdge = Edge<
  { insertAt: number; onInsert: (index: number, position: { x: number; y: number }) => void },
  'roadmap'
>;
type RoadmapUpdater = (roadmap: StudyRoadmap) => StudyRoadmap;
type FlowPosition = { x: number; y: number };

function roadmapDraftKey(userTagId: string, roadmapId: string) {
  return `study-roadmap-draft:${userTagId}:${roadmapId}`;
}

function roadmapPositionKey(userTagId: string, roadmapId: string) {
  return `study-roadmap-positions:${userTagId}:${roadmapId}`;
}

function legacyCustomRoadmapsKey(userTagId: string) {
  return `study-custom-roadmaps:${userTagId}`;
}

function getLegacyCustomRoadmaps(userTagId: string): StudyRoadmap[] {
  try {
    const ids: unknown = JSON.parse(
      window.localStorage.getItem(legacyCustomRoadmapsKey(userTagId)) ?? '[]',
    );
    if (!Array.isArray(ids)) return [];
    return ids.flatMap((id) => {
      if (typeof id !== 'string') return [];
      const saved = window.localStorage.getItem(roadmapDraftKey(userTagId, id));
      if (!saved) return [];
      const roadmap: unknown = JSON.parse(saved);
      return isStudyRoadmap(roadmap) && roadmap.id === id ? [roadmap] : [];
    });
  } catch {
    return [];
  }
}

function removeLegacyCustomRoadmap(userTagId: string, roadmapId: string) {
  const key = legacyCustomRoadmapsKey(userTagId);
  try {
    const ids: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    if (Array.isArray(ids)) {
      window.localStorage.setItem(
        key,
        JSON.stringify(ids.filter((id) => id !== roadmapId)),
      );
    }
    window.localStorage.removeItem(roadmapDraftKey(userTagId, roadmapId));
    window.localStorage.removeItem(roadmapPositionKey(userTagId, roadmapId));
  } catch {
    // Ignore corrupted or inaccessible localStorage
  }
}

function isStudyRoadmap(value: unknown): value is StudyRoadmap {
  if (typeof value !== 'object' || value === null) return false;
  const roadmap = value as Record<string, unknown>;
  return (
    typeof roadmap.id === 'string' &&
    typeof roadmap.goal === 'string' &&
    typeof roadmap.title === 'string' &&
    typeof roadmap.overview === 'string' &&
    typeof roadmap.estimatedDuration === 'string' &&
    typeof roadmap.createdAt === 'string' &&
    Array.isArray(roadmap.steps) &&
    roadmap.steps.every((step) => {
      if (typeof step !== 'object' || step === null) return false;
      const item = step as Record<string, unknown>;
      return (
        typeof item.title === 'string' &&
        typeof item.objective === 'string' &&
        typeof item.estimatedDuration === 'string' &&
        Array.isArray(item.tasks) &&
        item.tasks.every((task) => typeof task === 'string')
      );
    })
  );
}

function getRoadmapDraft(roadmap: StudyRoadmap, userTagId?: string): StudyRoadmap {
  if (!userTagId) return roadmap;
  try {
    const stored = window.localStorage.getItem(roadmapDraftKey(userTagId, roadmap.id));
    if (!stored) return roadmap;
    const draft: unknown = JSON.parse(stored);
    return isStudyRoadmap(draft) && draft.id === roadmap.id ? draft : roadmap;
  } catch {
    return roadmap;
  }
}

function getRoadmapContent(roadmap: StudyRoadmap): RoadmapContent {
  return {
    goal: roadmap.goal,
    title: roadmap.title,
    overview: roadmap.overview,
    estimatedDuration: roadmap.estimatedDuration,
    steps: roadmap.steps,
  };
}

function getRoadmapValidationError(roadmap: StudyRoadmap): string | null {
  if (!roadmap.title.trim() || roadmap.title.length > 120) {
    return 'Roadmap name is required and must be 120 characters or fewer.';
  }
  if (roadmap.goal.length > 2000) return 'Goal must be 2,000 characters or fewer.';
  if (roadmap.overview.length > 12000) return 'Overview must be 12,000 characters or fewer.';
  if (roadmap.estimatedDuration.length > 120) return 'Roadmap duration must be 120 characters or fewer.';
  if (roadmap.steps.length > 100) return 'A roadmap can have at most 100 steps.';

  for (const [index, step] of roadmap.steps.entries()) {
    if (step.title.length > 200) return `Step ${index + 1} title must be 200 characters or fewer.`;
    if (step.objective.length > 4000) return `Step ${index + 1} objective must be 4,000 characters or fewer.`;
    if (step.estimatedDuration.length > 120) return `Step ${index + 1} duration must be 120 characters or fewer.`;
    if (step.tasks.length > 50) return `Step ${index + 1} can have at most 50 tasks.`;
    if (step.tasks.some((task) => task.length > 2000)) {
      return `Each task in step ${index + 1} must be 2,000 characters or fewer.`;
    }
  }
  return null;
}

async function loadRoadmapWithLegacyDraft(roadmapId: string, userTagId?: string) {
  const saved = await getRoadmap(roadmapId);
  const draft = getRoadmapDraft(saved, userTagId);
  return {
    roadmap: draft,
    hasUnsavedDraft:
      JSON.stringify(getRoadmapContent(draft)) !== JSON.stringify(getRoadmapContent(saved)),
  };
}

function RoadmapNode({ data }: NodeProps<RoadmapFlowNode>) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(data.autoEdit ?? false);
  const isGoal = data.kind === 'goal';

  const inputClassName =
    'nodrag min-w-0 w-full rounded-md border border-outline bg-bg-main px-2 py-1.5 text-xs text-text-main outline-none focus:border-primary';
  const finishEditing = () => {
    if (data.tasks) {
      data.onUpdate({ tasks: data.tasks.map((task) => task.trim()).filter(Boolean) });
    }
    setEditing(false);
  };

  return (
    <article
      className={`nowheel min-w-0 w-[260px] max-w-[260px] max-h-[480px] overflow-x-hidden overflow-y-auto overscroll-y-contain break-words rounded-xl border p-3 border-outline [overflow-wrap:anywhere] ${
        isGoal
          ? 'border-primary/40 bg-primary/10 text-text-main'
          : 'border-outline bg-bg-surface text-on-surface'
      }`}
    >
      <Handle id="in-left" type="target" position={Position.Left} className="!opacity-0" />
      <Handle id="out-left" type="source" position={Position.Left} className="!opacity-0" />
      <Handle id="in-right" type="target" position={Position.Right} className="!opacity-0" />
      <Handle id="out-right" type="source" position={Position.Right} className="!opacity-0" />
      <Handle id="in-top" type="target" position={Position.Top} className="!opacity-0" />
      <Handle id="out-top" type="source" position={Position.Top} className="!opacity-0" />
      <Handle id="in-bottom" type="target" position={Position.Bottom} className="!opacity-0" />
      <Handle id="out-bottom" type="source" position={Position.Bottom} className="!opacity-0" />
      <div className="flex items-start justify-between gap-2">
        <div className={`min-w-0 max-w-[160px] break-words pt-1 text-[10px] font-medium uppercase tracking-wide [overflow-wrap:anywhere] ${isGoal ? 'text-primary' : 'text-text-muted'}`}>
          {isGoal ? t('roadmap.goal', 'Goal') : data.duration}
        </div>
        <div className="flex items-center gap-1">
          {data.onAddAfter && (
            <button
              type="button"
              className="nodrag rounded p-1 text-text-muted hover:bg-primary/10 hover:text-primary"
              aria-label={t('roadmap.addStep', 'Add step')}
              title={t('roadmap.addStep', 'Add step')}
              onClick={data.onAddAfter}
            >
              <Plus size={13} />
            </button>
          )}
          {!isGoal && data.onDelete && (
            <button
              type="button"
              className="nodrag rounded p-1 text-text-muted hover:bg-error/10 hover:text-error"
              aria-label={t('roadmap.deleteStep', 'Delete step')}
              title={t('roadmap.deleteStep', 'Delete step')}
              onClick={data.onDelete}
            >
              <Trash2 size={13} />
            </button>
          )}
          <button
            type="button"
            className="nodrag rounded p-1 text-text-muted hover:bg-surface-container-high hover:text-text-main"
            aria-label={editing ? t('roadmap.doneEditing', 'Done editing') : t('roadmap.editNode', 'Edit node')}
            title={editing ? t('roadmap.doneEditing', 'Done editing') : t('roadmap.editNode', 'Edit node')}
            onClick={() => {
              if (editing) finishEditing();
              else setEditing(true);
            }}
          >
            {editing ? <span className="px-1 text-[10px] font-medium">{t('roadmap.done', 'Done')}</span> : <Pencil size={13} />}
          </button>
        </div>
      </div>
      {editing ? (
        <div
          className="nodrag mt-2 space-y-2"
          onKeyDown={(event) => {
            const isTextarea = event.target instanceof HTMLTextAreaElement;
            if (
              event.key === 'Enter' &&
              !event.nativeEvent.isComposing &&
              !(isTextarea && event.shiftKey && !event.ctrlKey && !event.metaKey)
            ) {
              event.preventDefault();
              finishEditing();
            }
          }}
        >
          <p className="text-[9px] text-text-muted">
            {t('roadmap.enterToFinish', 'Enter to finish · Shift+Enter for a new line')}
          </p>
          <label className="block text-[10px] text-text-muted">
            {t('roadmap.nodeTitle', 'Title')}
            <input
              className={`${inputClassName} mt-1`}
              value={data.title}
              autoFocus={data.autoEdit}
              maxLength={200}
              onChange={(event) => data.onUpdate({ title: event.target.value })}
            />
          </label>
          <label className="block text-[10px] text-text-muted">
            {isGoal ? t('roadmap.overview', 'Overview') : t('roadmap.objective', 'Objective')}
            <textarea
              className={`${inputClassName} mt-1 max-h-32 resize-y overflow-y-auto break-words [overflow-wrap:anywhere]`}
              rows={3}
              value={data.objective ?? ''}
              maxLength={isGoal ? 12000 : 4000}
              onChange={(event) => data.onUpdate({ objective: event.target.value })}
            />
          </label>
          {!isGoal && (
            <>
              <label className="block text-[10px] text-text-muted">
                {t('roadmap.duration', 'Duration')}
                <input
                  className={`${inputClassName} mt-1`}
                  value={data.duration ?? ''}
                  maxLength={120}
                  onChange={(event) => data.onUpdate({ duration: event.target.value })}
                />
              </label>
              <label className="block text-[10px] text-text-muted">
                {t('roadmap.tasks', 'Tasks (one per line)')}
                <textarea
                  className={`${inputClassName} mt-1 max-h-40 resize-y overflow-y-auto break-words [overflow-wrap:anywhere]`}
                  rows={4}
                  value={(data.tasks ?? []).join('\n')}
                  maxLength={100000}
                  onChange={(event) => data.onUpdate({ tasks: event.target.value.split('\n') })}
                />
              </label>
            </>
          )}
        </div>
      ) : (
        <>
          <h3 className="mt-1.5 break-words text-sm font-semibold leading-5 [overflow-wrap:anywhere]">{data.title}</h3>
          {data.objective && <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-4 text-text-muted [overflow-wrap:anywhere]">{data.objective}</p>}
          {data.tasks && data.tasks.some((task) => task.trim()) && (
            <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto border-t border-outline pt-2">
              {data.tasks.filter((task) => task.trim()).map((task, index) => (
                <li key={`${task}-${index}`} className="flex min-w-0 items-start gap-2 break-words text-[11px] leading-4 text-on-surface-variant [overflow-wrap:anywhere]">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-text-muted" />
                  {task}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </article>
  );
}

function RoadmapEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
  data,
}: EdgeProps<RoadmapFlowEdge>) {
  const { t } = useTranslation();
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });
  return (
    <>
      <BaseEdge id={id} path={edgePath} markerEnd={markerEnd} style={style} />
      <EdgeLabelRenderer>
        <button
          type="button"
          className="nodrag nopan pointer-events-auto absolute z-10 flex h-6 w-6 items-center justify-center rounded-md border border-outline bg-bg-surface text-text-muted shadow-sm transition-colors hover:border-primary hover:bg-primary hover:text-on-primary"
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)` }}
          aria-label={t('roadmap.insertStep', 'Insert roadmap step')}
          title={t('roadmap.insertStep', 'Insert roadmap step')}
          onClick={(event) => {
            event.stopPropagation();
            if (data) data.onInsert(data.insertAt, { x: labelX, y: labelY });
          }}
        >
          <Plus size={14} />
        </button>
      </EdgeLabelRenderer>
    </>
  );
}

function EmptyRoadmapControl({
  onAddFirstStep,
}: {
  onAddFirstStep: (position: FlowPosition) => void;
}) {
  const { t } = useTranslation();
  const reactFlow = useReactFlow();
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
      <button
        type="button"
        className="pointer-events-auto flex h-11 items-center gap-2 rounded-full border border-outline bg-bg-surface px-4 text-sm font-medium text-text-main shadow-md transition-colors hover:border-primary hover:text-primary"
        onClick={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          onAddFirstStep(
            reactFlow.screenToFlowPosition({
              x: bounds.left + bounds.width / 2,
              y: bounds.top + bounds.height / 2,
            }),
          );
        }}
      >
        <Plus size={16} />
        {t('roadmap.addFirstStep', 'Add first step')}
      </button>
    </div>
  );
}

const nodeTypes = { roadmap: RoadmapNode };
const edgeTypes = { roadmap: RoadmapEdge };

function getDefaultPosition(index: number) {
  const row = Math.floor(index / 4);
  const column = row % 2 === 0 ? index % 4 : 3 - (index % 4);
  return { x: 340 + column * 310, y: row * 320 };
}

function getPositionsFromStorage(storageKey: string): Record<string, { x: number; y: number }> {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}');
    if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) return {};
    return Object.fromEntries(
      Object.entries(stored).filter(([, position]) =>
        typeof position === 'object' &&
        position !== null &&
        'x' in position &&
        'y' in position &&
        typeof position.x === 'number' &&
        Number.isFinite(position.x) &&
        typeof position.y === 'number' &&
        Number.isFinite(position.y),
      ),
    ) as Record<string, { x: number; y: number }>;
  } catch {
    return {};
  }
}

function createRoadmapNodes(
  roadmap: StudyRoadmap,
  positions: Record<string, { x: number; y: number }>,
  updateRoadmap: (update: RoadmapUpdater) => void,
  removeStep: (index: number) => void,
  insertStep: (index: number, position: FlowPosition) => void,
  editingStepIndex: number | null,
): RoadmapFlowNode[] {
  const goalPosition = positions.goal ?? { x: 0, y: 0 };
  const nodes: RoadmapFlowNode[] = [];
  if (roadmap.goal) {
    nodes.push({
      id: 'goal',
      type: 'roadmap',
      position: goalPosition,
      data: {
        kind: 'goal',
        title: roadmap.goal,
        objective: roadmap.overview,
        onAddAfter: roadmap.steps.length === 0 && roadmap.steps.length < 100
          ? () => {
              const nextPosition = getDefaultPosition(0);
              insertStep(0, { x: nextPosition.x + 130, y: nextPosition.y + 37 });
            }
          : undefined,
        onUpdate: (patch) => updateRoadmap((current) => ({
          ...current,
          goal: patch.title ?? current.goal,
          overview: patch.objective ?? current.overview,
        })),
      },
    });
  }
  nodes.push(...roadmap.steps.map((step, index) => ({
      id: `step-${index}`,
      type: 'roadmap' as const,
      position: positions[`step-${index}`] ?? getDefaultPosition(index),
      data: {
        kind: 'step' as const,
        title: step.title,
        objective: step.objective,
        duration: step.estimatedDuration,
        tasks: step.tasks,
        onDelete: () => removeStep(index),
        onAddAfter: index === roadmap.steps.length - 1 && roadmap.steps.length < 100
          ? () => {
              const currentPosition = positions[`step-${index}`] ?? getDefaultPosition(index);
              const nextPosition = { x: currentPosition.x + 310, y: currentPosition.y };
              insertStep(index + 1, { x: nextPosition.x + 130, y: nextPosition.y + 37 });
            }
          : undefined,
        autoEdit: editingStepIndex === index,
        onUpdate: (patch: RoadmapNodePatch) => updateRoadmap((current) => {
          const currentStep = current.steps[index];
          if (!currentStep) return current;
          const steps = [...current.steps];
          steps[index] = {
            ...currentStep,
            title: patch.title ?? currentStep.title,
            objective: patch.objective ?? currentStep.objective,
            estimatedDuration: patch.duration ?? currentStep.estimatedDuration,
            tasks: patch.tasks ?? currentStep.tasks,
          };
          return { ...current, steps };
        }),
      },
    })));
  return nodes;
}

function getNoteSnippet(content?: string) {
  const text = content?.replace(/\s+/g, ' ').trim();
  if (!text) return 'Empty note';
  return text.length > 120 ? `${text.slice(0, 120).trimEnd()}…` : text;
}

function getConnectionHandles(source: { x: number; y: number }, target: { x: number; y: number }) {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0
      ? { sourceHandle: 'out-right', targetHandle: 'in-left' }
      : { sourceHandle: 'out-left', targetHandle: 'in-right' };
  }
  return dy >= 0
    ? { sourceHandle: 'out-bottom', targetHandle: 'in-top' }
    : { sourceHandle: 'out-top', targetHandle: 'in-bottom' };
}

function RoadmapCanvas({
  roadmap,
  positionStorageKey,
  onRoadmapChange,
  onInsertStep,
  onRemoveStep,
  onStorageError,
}: {
  roadmap: StudyRoadmap;
  positionStorageKey: string;
  onRoadmapChange: (update: RoadmapUpdater) => void;
  onInsertStep: (index: number) => void;
  onRemoveStep: (index: number) => void;
  onStorageError: (message: string) => void;
}) {
  const themeColors = {
    edge: 'var(--color-outline)',
    background: 'var(--color-outline-variant)',
    goal: 'var(--color-primary)',
    step: 'var(--color-surface-container-highest)',
    mask: 'color-mix(in srgb, var(--color-bg-main) 70%, transparent)',
  };
  const updateNode = useCallback(
    (update: RoadmapUpdater) => onRoadmapChange(update),
    [onRoadmapChange],
  );
  const removeStepRef = useRef(onRemoveStep);
  const removeNode = useCallback((index: number) => removeStepRef.current(index), []);
  const insertStepRef = useRef<(index: number, position: FlowPosition) => void>(
    (index) => onInsertStep(index),
  );
  const insertNode = useCallback(
    (index: number, position: FlowPosition) => insertStepRef.current(index, position),
    [],
  );
  const [editingStepIndex, setEditingStepIndex] = useState<number | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState(
    createRoadmapNodes(
      roadmap,
      getPositionsFromStorage(positionStorageKey),
      updateNode,
      removeNode,
      insertNode,
      editingStepIndex,
    ),
  );

  useEffect(() => {
    setNodes((currentNodes) => {
      const positions = Object.fromEntries(
        currentNodes.map((node) => [node.id, node.position]),
      );
      return createRoadmapNodes(
        roadmap,
        { ...getPositionsFromStorage(positionStorageKey), ...positions },
        updateNode,
        removeNode,
        insertNode,
        editingStepIndex,
      );
    });
  }, [roadmap, positionStorageKey, setNodes, updateNode, removeNode, insertNode, editingStepIndex]);

  const edges: RoadmapFlowEdge[] = roadmap.steps.flatMap((_, index) => {
    if (index === 0 && !roadmap.goal) return [];
    const source = index === 0 ? 'goal' : `step-${index - 1}`;
    const target = `step-${index}`;
    return [{
      id: `roadmap-edge-${index}`,
      source,
      target,
      ...getConnectionHandles(
        nodes.find((node) => node.id === source)?.position ?? { x: 0, y: 0 },
        nodes.find((node) => node.id === target)?.position ?? getDefaultPosition(index),
      ),
      type: 'roadmap',
      data: { insertAt: index, onInsert: onInsertStep },
      markerEnd: { type: MarkerType.ArrowClosed, color: themeColors.edge },
      style: { stroke: themeColors.edge, strokeWidth: 1.5 },
    }];
  });

  const handleInsertStep = (index: number, insertPosition: { x: number; y: number }) => {
    if (roadmap.steps.length >= 100) {
      onStorageError('A roadmap can have at most 100 steps.');
      return;
    }
    const newPosition = { x: insertPosition.x - 130, y: insertPosition.y - 37 };
    setEditingStepIndex(index);
    const shiftedNodes = nodes.map((node) => {
      if (node.id === 'goal') return node;
      const currentIndex = Number(node.id.slice('step-'.length));
      if (currentIndex < index) return node;
      const currentDefault = getDefaultPosition(currentIndex);
      const nextDefault = getDefaultPosition(currentIndex + 1);
      return {
        ...node,
        id: `step-${currentIndex + 1}`,
        position: {
          x: node.position.x + nextDefault.x - currentDefault.x,
          y: node.position.y + nextDefault.y - currentDefault.y,
        },
      };
    });
    setNodes(shiftedNodes);
    try {
      window.localStorage.setItem(
        positionStorageKey,
        JSON.stringify({
          ...Object.fromEntries(shiftedNodes.map((node) => [node.id, node.position])),
          [`step-${index}`]: newPosition,
        }),
      );
    } catch {
      onStorageError('Could not save roadmap positions on this device.');
    }
    onInsertStep(index);
  };
  insertStepRef.current = handleInsertStep;

  const handleNodeDragStop = (_event: unknown, node: RoadmapFlowNode) => {
    const positions = getPositionsFromStorage(positionStorageKey);
    positions[node.id] = node.position;
    try {
      window.localStorage.setItem(positionStorageKey, JSON.stringify(positions));
    } catch {
      onStorageError('Could not save roadmap positions on this device.');
    }
  };

  const handleRemoveStep = (index: number) => {
    const remainingNodes = nodes.flatMap((node) => {
      if (node.id === 'goal') return [node];
      const currentIndex = Number(node.id.slice('step-'.length));
      if (currentIndex === index) return [];
      return currentIndex > index
        ? [{ ...node, id: `step-${currentIndex - 1}` }]
        : [node];
    });
    setNodes(remainingNodes);
    try {
      window.localStorage.setItem(
        positionStorageKey,
        JSON.stringify(Object.fromEntries(remainingNodes.map((node) => [node.id, node.position]))),
      );
    } catch {
      onStorageError('Could not save roadmap positions on this device.');
    }
    onRemoveStep(index);
  };
  removeStepRef.current = handleRemoveStep;

  return (
    <ReactFlow
      nodes={nodes}
      onNodesChange={onNodesChange}
      edges={edges.map((edge) => ({
        ...edge,
        data: { ...edge.data, onInsert: handleInsertStep },
      }))}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onNodeDragStop={handleNodeDragStop}
      fitView
      fitViewOptions={{ padding: 0.12 }}
      minZoom={0.15}
      maxZoom={1.5}
      nodesConnectable={false}
      proOptions={{ hideAttribution: false }}
    >
      <Background variant={BackgroundVariant.Dots} gap={24} size={1} color={themeColors.background} />
      <MiniMap
        pannable
        zoomable
        style={{ width: 100, height: 70 }}
        nodeColor={(node) => node.id === 'goal' ? themeColors.goal : themeColors.step}
        maskColor={themeColors.mask}
      />
      {!roadmap.goal && roadmap.steps.length === 0 && (
        <EmptyRoadmapControl onAddFirstStep={(position) => handleInsertStep(0, position)} />
      )}
    </ReactFlow>
  );
}

export function MyAiRoadmap() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [notes, setNotes] = useState<FileNode[]>([]);
  const [selectedNoteIds, setSelectedNoteIds] = useState<Set<string>>(new Set());
  const [savedRoadmaps, setSavedRoadmaps] = useState<RoadmapSummary[]>([]);
  const [selectedRoadmap, setSelectedRoadmap] = useState<StudyRoadmap | null>(null);
  const [editingRoadmapTitle, setEditingRoadmapTitle] = useState(false);
  const [roadmapTitleDraft, setRoadmapTitleDraft] = useState('');
  const [goal, setGoal] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [creatingRoadmap, setCreatingRoadmap] = useState(false);
  const [savingRoadmap, setSavingRoadmap] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [dirtyRoadmapId, setDirtyRoadmapId] = useState<string | null>(null);
  const [dailyUsage, setDailyUsage] = useState<AiDailyUsage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mobilePanel, setMobilePanel] = useState<'roadmaps' | 'canvas' | 'generator'>('canvas');
  const selectedRoadmapRef = useRef<StudyRoadmap | null>(selectedRoadmap);
  const dirtyRoadmapIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user?.userTagId) {
      setLoading(false);
      setDailyUsage(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    Promise.all([
      getNotes(user.userTagId),
      getRoadmaps(),
      getAiDailyUsage(user.userTagId),
    ])
      .then(async ([loadedNotes, roadmaps, usage]) => {
        if (cancelled) return;
        setDailyUsage(usage);
        const noteNodes = loadedNotes.filter((note) => note.type === 'note');
        setNotes(noteNodes);
        setSelectedNoteIds(new Set(noteNodes.slice(0, 10).map((note) => note.id)));
        const legacyRoadmaps = getLegacyCustomRoadmaps(user.userTagId);
        const legacySummaries = legacyRoadmaps.map(
          ({ id, title, goal, estimatedDuration, createdAt }) => ({
            id,
            title,
            goal,
            estimatedDuration,
            createdAt,
          }),
        );
        const allRoadmaps = [...legacySummaries, ...roadmaps];
        setSavedRoadmaps(allRoadmaps);
        if (legacyRoadmaps[0]) {
          const roadmap = legacyRoadmaps[0];
          selectedRoadmapRef.current = roadmap;
          dirtyRoadmapIdRef.current = roadmap.id;
          setSelectedRoadmap(roadmap);
          setDirtyRoadmapId(roadmap.id);
          setSavingRoadmap(false);
          setSaveFailed(false);
          setGoal(roadmap.goal);
        } else if (roadmaps[0]) {
          const loaded = await loadRoadmapWithLegacyDraft(roadmaps[0].id, user.userTagId);
          if (!cancelled) {
            selectedRoadmapRef.current = loaded.roadmap;
            setSelectedRoadmap(loaded.roadmap);
            dirtyRoadmapIdRef.current = loaded.hasUnsavedDraft ? loaded.roadmap.id : null;
            setDirtyRoadmapId(loaded.hasUnsavedDraft ? loaded.roadmap.id : null);
            setSavingRoadmap(false);
            setSaveFailed(false);
            setGoal(loaded.roadmap.goal);
          }
        }
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Failed to load study data');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.userTagId]);

  const updateSelectedRoadmap = useCallback((update: RoadmapUpdater) => {
    const current = selectedRoadmapRef.current;
    if (!current) return;
    const updated = update(current);
    selectedRoadmapRef.current = updated;
    setSelectedRoadmap(updated);
    dirtyRoadmapIdRef.current = updated.id;
    setDirtyRoadmapId(updated.id);
    setSavingRoadmap(false);
    setSaveFailed(false);
    setError(null);
  }, []);

  const handleSaveRoadmap = async () => {
    const snapshot = selectedRoadmapRef.current;
    if (!snapshot || dirtyRoadmapIdRef.current !== snapshot.id || savingRoadmap) return;
    const validationError = getRoadmapValidationError(snapshot);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSavingRoadmap(true);
    setError(null);
    try {
      const saved = snapshot.id.startsWith('custom-')
        ? await createCustomRoadmap(getRoadmapContent(snapshot))
        : await updateRoadmap(snapshot.id, getRoadmapContent(snapshot));
      selectedRoadmapRef.current = saved;
      setSelectedRoadmap(saved);
      dirtyRoadmapIdRef.current = null;
      setDirtyRoadmapId(null);
      setSaveFailed(false);
      setSavedRoadmaps((current) => {
        const updatedList = current.map((item) => item.id === snapshot.id ? saved : item);
        return updatedList.some((item) => item.id === saved.id)
          ? updatedList
          : [saved, ...updatedList];
      });
      if (user?.userTagId) {
        try {
          if (snapshot.id.startsWith('custom-')) {
            const oldPositionsKey = roadmapPositionKey(user.userTagId, snapshot.id);
            const positions = window.localStorage.getItem(oldPositionsKey);
            removeLegacyCustomRoadmap(user.userTagId, snapshot.id);
            if (positions) {
              window.localStorage.setItem(
                roadmapPositionKey(user.userTagId, saved.id),
                positions,
              );
            }
          } else {
            window.localStorage.removeItem(roadmapDraftKey(user.userTagId, snapshot.id));
          }
        } catch {
          setError('Roadmap saved, but local draft data could not be cleaned up.');
        }
      }
    } catch (saveError: unknown) {
      setSaveFailed(true);
      setError(
        saveError instanceof Error
          ? `Could not save roadmap: ${saveError.message}`
          : 'Could not save roadmap.',
      );
    } finally {
      setSavingRoadmap(false);
    }
  };

  const openRoadmap = useCallback(async (roadmap: RoadmapSummary) => {
    if (selectedRoadmapRef.current?.id === roadmap.id) return;
    if (
      selectedRoadmapRef.current &&
      dirtyRoadmapIdRef.current === selectedRoadmapRef.current.id &&
      !window.confirm('You have unsaved changes. Discard them and open another roadmap?')
    ) {
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const selected = roadmap.id.startsWith('custom-')
        ? getLegacyCustomRoadmaps(user?.userTagId ?? '').find((item) => item.id === roadmap.id)
        : await loadRoadmapWithLegacyDraft(roadmap.id, user?.userTagId);
      if (!selected) throw new Error('Could not load this roadmap.');
      const loadedRoadmap = 'roadmap' in selected ? selected.roadmap : selected;
      const hasUnsavedDraft = 'roadmap' in selected && selected.hasUnsavedDraft;
      selectedRoadmapRef.current = loadedRoadmap;
      setSelectedRoadmap(loadedRoadmap);
      dirtyRoadmapIdRef.current = hasUnsavedDraft || loadedRoadmap.id.startsWith('custom-')
        ? loadedRoadmap.id
        : null;
      setDirtyRoadmapId(dirtyRoadmapIdRef.current);
      setSavingRoadmap(false);
      setSaveFailed(false);
      setGoal(loadedRoadmap.goal);
      setMobilePanel('canvas');
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to open roadmap');
    } finally {
      setLoading(false);
    }
  }, [user?.userTagId]);

  useEffect(() => {
    setEditingRoadmapTitle(false);
    setRoadmapTitleDraft(selectedRoadmap?.title ?? '');
  }, [selectedRoadmap?.id, selectedRoadmap?.title]);

  const saveRoadmapTitle = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = roadmapTitleDraft.trim();
    if (!title) {
      setError('Roadmap name cannot be empty.');
      return;
    }
    updateSelectedRoadmap((current) => ({ ...current, title }));
    setEditingRoadmapTitle(false);
    setError(null);
  };

  useEffect(() => {
    if (!selectedRoadmap) return;
    setGoal(selectedRoadmap.goal);
    setSavedRoadmaps((current) =>
      current.map((item) =>
        item.id === selectedRoadmap.id
          ? {
              ...item,
              title: selectedRoadmap.title,
              goal: selectedRoadmap.goal,
              estimatedDuration: selectedRoadmap.estimatedDuration,
            }
          : item,
      ),
    );
  }, [selectedRoadmap, user?.userTagId]);

  const insertRoadmapStep = useCallback((index: number) => {
    updateSelectedRoadmap((current) => ({
      ...current,
      steps: [
        ...current.steps.slice(0, index),
        {
          title: 'New step',
          objective: '',
          estimatedDuration: '',
          tasks: [],
        },
        ...current.steps.slice(index),
      ],
    }));
  }, [updateSelectedRoadmap]);

  const removeRoadmapStep = useCallback((index: number) => {
    updateSelectedRoadmap((current) => ({
      ...current,
      steps: current.steps.filter((_, stepIndex) => stepIndex !== index),
    }));
  }, [updateSelectedRoadmap]);

  const startNewRoadmap = async () => {
    const current = selectedRoadmapRef.current;
    if (
      current &&
      dirtyRoadmapIdRef.current === current.id &&
      !window.confirm('You have unsaved changes. Discard them and create a new roadmap?')
    ) {
      return;
    }
    setError(null);
    setCreatingRoadmap(true);
    try {
      const roadmap = await createCustomRoadmap({
      goal: '',
      title: 'Untitled roadmap',
      overview: '',
      estimatedDuration: '',
      steps: [],
      });
      selectedRoadmapRef.current = roadmap;
      dirtyRoadmapIdRef.current = null;
      setSelectedRoadmap(roadmap);
      setDirtyRoadmapId(null);
      setSavingRoadmap(false);
      setSaveFailed(false);
      setSavedRoadmaps((current) => [roadmap, ...current.filter((item) => item.id !== roadmap.id)]);
      setGoal('');
      setMobilePanel('canvas');
    } catch (createError: unknown) {
      setError(createError instanceof Error ? createError.message : 'Failed to create roadmap');
    } finally {
      setCreatingRoadmap(false);
    }
  };

  const toggleNote = (id: string) => {
    const next = new Set(selectedNoteIds);
    if (next.has(id)) next.delete(id);
    else if (next.size < 10) next.add(id);
    else {
      setError('Choose up to 10 notes.');
      return;
    }
    setSelectedNoteIds(next);
  };

  const handleGenerate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (goal.trim().length < 3) {
      setError('Enter what you want to learn.');
      return;
    }
    if (goal.trim().length > 2000) {
      setError('Goal must be 2,000 characters or fewer.');
      return;
    }

    const selectedNotes = notes
      .filter((note) => selectedNoteIds.has(note.id))
      .map((note) => ({ name: note.name.trim(), content: note.content ?? '' }));
    const invalidNote = selectedNotes.find(
      (note) => !note.name || note.name.length > 120 || note.content.length > 12000,
    );
    if (invalidNote) {
      setError(
        !invalidNote.name
          ? 'Selected notes must have a name.'
          : invalidNote.name.length > 120
            ? 'Selected note names must be 120 characters or fewer.'
            : 'Selected note content must be 12,000 characters or fewer.',
      );
      return;
    }
    const current = selectedRoadmapRef.current;
    if (
      current &&
      dirtyRoadmapIdRef.current === current.id &&
      !window.confirm('You have unsaved changes. Discard them and generate another roadmap?')
    ) {
      return;
    }

    setGenerating(true);
    setError(null);
    try {
      const roadmap = await generateStudyRoadmap(goal.trim(), selectedNotes);
      selectedRoadmapRef.current = roadmap;
      dirtyRoadmapIdRef.current = null;
      setSelectedRoadmap(roadmap);
      setDirtyRoadmapId(null);
      setSavingRoadmap(false);
      setSaveFailed(false);
      setSavedRoadmaps((current) => [roadmap, ...current]);
    } catch (generationError: unknown) {
      setError(generationError instanceof Error ? generationError.message : 'Failed to generate roadmap');
    } finally {
      if (user?.userTagId) {
        try {
          setDailyUsage(await getAiDailyUsage(user.userTagId));
        } catch (usageError) {
          if (usageError instanceof Error) {
            setError((current) => current ?? usageError.message);
          }
        }
      }
      setGenerating(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedRoadmap) return;
    try {
      if (selectedRoadmap.id.startsWith('custom-') && user?.userTagId) {
        removeLegacyCustomRoadmap(user.userTagId, selectedRoadmap.id);
      } else {
        await deleteRoadmap(selectedRoadmap.id);
      }
      if (user?.userTagId) {
        try {
          window.localStorage.removeItem(roadmapDraftKey(user.userTagId, selectedRoadmap.id));
          window.localStorage.removeItem(roadmapPositionKey(user.userTagId, selectedRoadmap.id));
        } catch {
          // Ignore inaccessible localStorage
        }
      }
      const remaining = savedRoadmaps.filter((roadmap) => roadmap.id !== selectedRoadmap.id);
      setSavedRoadmaps(remaining);
      selectedRoadmapRef.current = null;
      dirtyRoadmapIdRef.current = null;
      setSelectedRoadmap(null);
      setDirtyRoadmapId(null);
      if (remaining[0]) await openRoadmap(remaining[0]);
    } catch (deleteError: unknown) {
      setError(deleteError instanceof Error ? deleteError.message : 'Failed to delete roadmap');
    }
  };

  const hasUnsavedChanges =
    !!selectedRoadmap && dirtyRoadmapId === selectedRoadmap.id;
  const roadmapValidationError =
    hasUnsavedChanges && selectedRoadmap
      ? getRoadmapValidationError(selectedRoadmap)
      : null;

  return (
    <main className="flex h-full min-h-0 w-full flex-col gap-2 overflow-hidden bg-bg-main p-2 text-on-surface sm:gap-4 sm:p-5 lg:flex-row">
      <nav className="grid shrink-0 grid-cols-3 gap-1 rounded-lg border border-outline bg-bg-surface p-1 lg:hidden" aria-label={t('roadmap.workspaceNavigation', 'Roadmap workspace panels')}>
        {([
          ['roadmaps', t('roadmap.title', 'Roadmaps')],
          ['canvas', t('roadmap.canvasPanel', 'Map')],
          ['generator', t('roadmap.generatorPanel', 'Generate')],
        ] as const).map(([panel, label]) => (
          <button
            key={panel}
            type="button"
            aria-pressed={mobilePanel === panel}
            onClick={() => setMobilePanel(panel)}
            className={`rounded-md px-2 py-2 text-xs font-medium transition-colors ${
              mobilePanel === panel
                ? 'bg-primary-container text-on-primary-container'
                : 'text-text-muted hover:bg-surface-container-high'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>
      <aside className={`min-h-0 w-full flex-1 shrink-0 flex-col overflow-hidden rounded-xl border border-outline bg-bg-surface lg:flex lg:w-56 lg:flex-none ${mobilePanel === 'roadmaps' ? 'flex' : 'hidden'}`}>
        <div className="flex h-12 items-center justify-between border-b border-outline px-3">
          <h1 className="text-sm font-semibold text-text-main">{t('roadmap.title', 'Roadmaps')}</h1>
          <button
            type="button"
            onClick={() => void startNewRoadmap()}
            disabled={creatingRoadmap}
            aria-label={t('roadmap.newRoadmap', 'New roadmap')}
            title={t('roadmap.newRoadmap', 'New roadmap')}
            className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-container-high hover:text-text-main"
          >
            <Plus size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {savedRoadmaps.map((roadmap) => (
            <div key={roadmap.id} className="mb-1">
              <button
                type="button"
                onClick={() => void openRoadmap(roadmap)}
                className={`w-full rounded-lg px-2.5 py-2 text-left transition-colors ${
                  selectedRoadmap?.id === roadmap.id
                    ? 'border border-primary/30 bg-primary/15 text-text-main'
                    : 'text-text-muted hover:bg-surface-container-high/60 hover:text-on-surface'
                }`}
              >
                <span className="block truncate text-xs font-medium">{roadmap.title}</span>
                <span className="mt-1 block truncate text-[10px] text-text-muted">{roadmap.goal}</span>
              </button>
            </div>
          ))}
          {!loading && savedRoadmaps.length === 0 && (
            <p className="px-2 py-3 text-xs text-text-muted">{t('roadmap.noSaved', 'No saved roadmaps.')}</p>
          )}
        </div>
      </aside>

      <section className={`min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-outline bg-bg-surface ${mobilePanel === 'canvas' ? 'flex' : 'hidden'} lg:flex`}>
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-outline px-4">
          <div className="flex min-w-0 items-center gap-2">
            {editingRoadmapTitle && selectedRoadmap ? (
              <form onSubmit={saveRoadmapTitle} className="flex min-w-0 items-center gap-1">
                <input
                  autoFocus
                  value={roadmapTitleDraft}
                  onChange={(event) => setRoadmapTitleDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') setEditingRoadmapTitle(false);
                  }}
                  maxLength={120}
                  aria-label={t('roadmap.name', 'Roadmap name')}
                  className="min-w-0 rounded border border-outline bg-bg-main px-2 py-1 text-sm text-text-main outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  className="rounded p-1 text-primary hover:bg-primary/10"
                  aria-label={t('roadmap.saveName', 'Save roadmap name')}
                  title={t('roadmap.saveName', 'Save roadmap name')}
                >
                  <Check size={15} />
                </button>
              </form>
            ) : (
              <>
                <span className="truncate text-sm font-medium text-on-surface">
                  {selectedRoadmap?.title ?? t('roadmap.newRoadmap', 'New roadmap')}
                </span>
                {selectedRoadmap && (
                  <button
                    type="button"
                    onClick={() => {
                      setRoadmapTitleDraft(selectedRoadmap.title);
                      setEditingRoadmapTitle(true);
                    }}
                    className="rounded p-1 text-text-muted hover:bg-surface-container-high hover:text-text-main"
                    aria-label={t('roadmap.editName', 'Edit roadmap name')}
                    title={t('roadmap.editName', 'Edit roadmap name')}
                  >
                    <Pencil size={13} />
                  </button>
                )}
              </>
            )}
            {selectedRoadmap && (
              <span className="hidden shrink-0 text-[10px] text-text-muted sm:inline">
                {saveFailed
                  ? t('roadmap.saveFailed', 'Save failed')
                  : savingRoadmap
                    ? t('roadmap.saving', 'Saving…')
                    : hasUnsavedChanges
                      ? t('roadmap.unsavedChanges', 'Unsaved changes')
                      : t('roadmap.savedToDatabase', 'Saved')}
              </span>
            )}
            {selectedRoadmap && (
              <span className="hidden shrink-0 items-center gap-1 text-xs text-text-muted sm:flex">
                <Clock3 size={13} />
                {selectedRoadmap.estimatedDuration}
              </span>
            )}
          </div>
          {selectedRoadmap && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => void handleSaveRoadmap()}
                disabled={!hasUnsavedChanges || savingRoadmap || !!roadmapValidationError}
                aria-label={t('roadmap.saveChanges', 'Save changes')}
                title={roadmapValidationError ?? t('roadmap.saveChanges', 'Save changes')}
                className="flex items-center gap-1 rounded-md bg-primary-container px-2 py-1.5 text-xs font-medium text-on-primary-container hover:bg-primary hover:text-on-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                {savingRoadmap ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />}
                <span className="hidden sm:inline">{t('roadmap.save', 'Save')}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                aria-label={t('roadmap.deleteRoadmap', 'Delete roadmap')}
                title={t('roadmap.deleteRoadmap', 'Delete roadmap')}
                className="rounded-md p-1.5 text-text-muted hover:bg-surface-container-high hover:text-text-main"
              >
                <Trash2 size={15} />
              </button>
            </div>
          )}
        </header>
        <div className="relative min-h-0 flex-1">
          {(error || roadmapValidationError) && selectedRoadmap && (
            <p role="alert" className="absolute left-3 right-3 top-3 z-10 max-h-20 overflow-y-auto break-words rounded-lg border border-error/30 bg-bg-surface/95 px-3 py-2 text-xs text-error [overflow-wrap:anywhere]">
              {error ?? roadmapValidationError}
            </p>
          )}
          {selectedRoadmap ? (
            <RoadmapCanvas
              key={selectedRoadmap.id}
              roadmap={selectedRoadmap}
              positionStorageKey={roadmapPositionKey(user?.userTagId ?? 'anonymous', selectedRoadmap.id)}
              onRoadmapChange={updateSelectedRoadmap}
              onInsertStep={insertRoadmapStep}
              onRemoveStep={removeRoadmapStep}
              onStorageError={setError}
            />
          ) : loading ? (
            <div className="flex h-full items-center justify-center text-text-muted">
              <LoaderCircle size={18} className="animate-spin" />
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-text-muted">
              {t('roadmap.emptyPrompt', 'Create a roadmap or choose a saved one.')}
            </div>
          )}
        </div>
      </section>

      <aside className={`min-h-0 w-full flex-1 shrink-0 flex-col overflow-hidden rounded-xl border border-outline bg-bg-surface lg:flex lg:w-[300px] lg:flex-none ${mobilePanel === 'generator' ? 'flex' : 'hidden'}`}>
        <form onSubmit={handleGenerate} className="flex min-h-0 flex-1 flex-col">
          <div className="border-b border-outline p-3">
            <label htmlFor="roadmap-goal" className="text-xs font-medium text-on-surface-variant">
              {t('roadmap.whatToLearn', 'What do you want to learn?')}
            </label>
            <textarea
              id="roadmap-goal"
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              maxLength={2000}
              rows={4}
              placeholder={t('roadmap.placeholderGoal', 'Enter a topic, target or deadline.')}
              className="mt-2 w-full resize-none rounded-lg border border-outline-variant bg-bg-main px-3 py-2 text-xs leading-5 text-text-main outline-none placeholder:text-text-muted focus:border-primary"
            />
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex h-10 shrink-0 items-center justify-between px-3">
              <span className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                <BookOpen size={14} />
                {t('roadmap.notes', 'Notes')}
              </span>
              <span className="text-[10px] text-text-muted">{selectedNoteIds.size}/10</span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
              {notes.map((note) => (
                <label key={note.id} className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-2 hover:bg-surface-container-high/50">
                  <input
                    type="checkbox"
                    checked={selectedNoteIds.has(note.id)}
                    onChange={() => toggleNote(note.id)}
                    className="mt-0.5 accent-primary"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-xs text-on-surface-variant">{note.name}</span>
                    <span className="mt-0.5 block line-clamp-2 text-[10px] leading-4 text-text-muted">
                      {getNoteSnippet(note.content)}
                    </span>
                  </span>
                </label>
              ))}
              {!loading && notes.length === 0 && (
                <p className="px-2 py-2 text-xs text-text-muted">{t('roadmap.noNotes', 'No notes.')}</p>
              )}
            </div>
          </div>

          {error && <p role="alert" className="px-3 py-2 text-xs text-error">{error}</p>}
          <div className="border-t border-outline p-3">
            {dailyUsage && (
              <p
                className="mb-2 text-center text-[10px] text-text-muted"
                title={t('roadmap.dailyUsageResetTooltip', 'Resets {{resetsAt}}', { resetsAt: new Date(dailyUsage.resetsAt).toLocaleString() })}
              >
                {t('roadmap.dailyGenerationsLeft', '{{remaining}} of {{limit}} generations left today', {
                  remaining: dailyUsage.roadmapGenerations.remaining,
                  limit: dailyUsage.roadmapGenerations.limit,
                })}
              </p>
            )}
            <button
              type="submit"
              disabled={
                generating ||
                loading ||
                goal.trim().length < 3 ||
                dailyUsage?.roadmapGenerations.remaining === 0
              }
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-container px-3 py-2.5 text-xs font-semibold text-on-primary-container transition-colors hover:bg-primary hover:text-on-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {generating && <LoaderCircle size={14} className="animate-spin" />}
              {generating
                ? t('roadmap.generatingBtn', 'Generating…')
                : t('roadmap.generateBtn', 'Generate roadmap')}
            </button>
          </div>
        </form>
      </aside>
    </main>
  );
}
