import { useEffect, useRef, useState } from 'react';
import { AiCopilot } from '../components/AiCopilot';
import NoteEditorPanel from '../components/NoteEditorPanel';
import { NoteBrowser, type FileNode } from '../components/NoteBrowser';
import { NoteGraph } from '../components/NoteGraph';

export function NoteTakerPage() {
  const userId = import.meta.env.VITE_USER_ID || 'demo-user';
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [nodes, setNodes] = useState<FileNode[]>([]);
  const [error, setError] = useState<string | null>(null);
  const saveTimers = useRef<Record<string, number>>({});
  const activeNote = nodes.find(n => n.id === activeNoteId);

  useEffect(() => {
    const loadNotes = async () => {
      try {
        const response = await fetch(`http://localhost:3000/notes?user=${encodeURIComponent(userId)}`);
        if (!response.ok) throw new Error(`Failed to load notes (${response.status})`);
        const loadedNodes = await response.json() as FileNode[];
        setNodes(loadedNodes);
        setActiveNoteId(loadedNodes.find(node => node.type === 'note')?.id ?? null);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load notes');
      }
    };
    void loadNotes();
  }, [userId]);

  const handleUpdateContent = (newContent: string) => {
    if (!activeNoteId) return;
    setNodes(prev => prev.map(n => n.id === activeNoteId ? { ...n, content: newContent } : n));
    window.clearTimeout(saveTimers.current[activeNoteId]);
    saveTimers.current[activeNoteId] = window.setTimeout(() => {
      void updateNode(activeNoteId, { type: 'note', content: newContent });
    }, 400);
  };

  const updateNode = async (
    id: string,
    body: { type: FileNode['type']; name?: string; content?: string; parentId?: string | null },
  ) => {
    const response = await fetch(`http://localhost:3000/notes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, userId }),
    });
    if (!response.ok) throw new Error(`Failed to update note (${response.status})`);
    return response.json() as Promise<FileNode>;
  };

  const createNode = async (input: {
    name: string;
    type: FileNode['type'];
    parentId: string | null;
  }) => {
    const response = await fetch('http://localhost:3000/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...input,
        userId,
        content: input.type === 'note' ? `# ${input.name}\n\nStart writing here...` : undefined,
      }),
    });
    if (!response.ok) throw new Error(`Failed to create ${input.type} (${response.status})`);
    const createdNode = await response.json() as FileNode;
    setActiveNoteId(createdNode.type === 'note' ? createdNode.id : activeNoteId);
    return createdNode;
  };

  const deleteNode = async (node: FileNode) => {
    const deletedIds = new Set([node.id]);
    if (node.type === 'folder') {
      let changed = true;
      while (changed) {
        changed = false;
        nodes.forEach((candidate) => {
          if (candidate.parentId && deletedIds.has(candidate.parentId) && !deletedIds.has(candidate.id)) {
            deletedIds.add(candidate.id);
            changed = true;
          }
        });
      }
    }

    const response = await fetch(
      `http://localhost:3000/notes/${encodeURIComponent(node.id)}?user=${encodeURIComponent(userId)}&type=${node.type}`,
      { method: 'DELETE' },
    );
    if (!response.ok) throw new Error(`Failed to delete ${node.type} (${response.status})`);
    if (activeNoteId && deletedIds.has(activeNoteId)) {
      setActiveNoteId(null);
    }
  };
  return (
    <div className="flex flex-col h-screen w-screen bg-[#0b0f19] text-slate-200 overflow-hidden font-sans">
      <header className="h-12 border-b border-slate-800/80 px-4 flex items-center justify-between shrink-0 bg-[#0e1320]">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-xs text-slate-400 font-mono tracking-wider">STUDIO WORKSPACE</span>
          </div>
          <span className="text-slate-700">|</span>
          <h1 className="text-sm font-bold text-white ml-2">AI NoteTaker Studio</h1>
        </div>
      </header>
      <div className="mx-5 mt-4 h-25 shrink-0 rounded-lg border border-dashed border-slate-700/80 bg-[repeating-linear-gradient(135deg,rgba(148,163,184,0.07)_0px,rgba(148,163,184,0.07)_8px,transparent_8px,transparent_16px)] flex items-center justify-center">
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-slate-500">Placeholder</span>
      </div>
      <div className="flex flex-1 min-h-0 overflow-hidden p-5 gap-4">
        <aside className="w-25 shrink-0 rounded-lg border border-dashed border-slate-700/80 bg-[repeating-linear-gradient(135deg,rgba(148,163,184,0.07)_0px,rgba(148,163,184,0.07)_8px,transparent_8px,transparent_16px)] flex items-center justify-center">
          <span className="-rotate-90 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.25em] text-slate-500">Placeholder</span>
        </aside>
        <aside className="w-80 shrink-0 flex flex-col gap-7 min-h-0">
          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            <NoteBrowser 
              activeNoteId={activeNoteId}
              onSelectNote={setActiveNoteId}
              nodes={nodes}
              setNodes={setNodes}
              onCreateItem={createNode}
              onDeleteItem={deleteNode}
              onError={setError}
            />
          </div>
          <div className="h-80 shrink-0">
            <NoteGraph
              nodes={nodes}
              activeNoteId={activeNoteId}
              onSelectNote={setActiveNoteId}
            />
          </div>
        </aside>
        <main className="flex-1 bg-[#111625] border border-slate-800/80 rounded-xl p-5 min-w-0 flex flex-col overflow-hidden shadow-2xl">
          <NoteEditorPanel 
            activeNote={activeNote}
            onUpdateContent={handleUpdateContent}
          />
        </main>
        <aside className="w-100 shrink-0 flex flex-col min-h-0 bg-[#111625] border border-slate-800/80 rounded-xl overflow-hidden shadow-xl">
          <AiCopilot 
            activeNoteId={activeNoteId || 'none'}
            noteContent={activeNote?.content}
            notes={nodes.filter((node) => node.type === 'note')}
            selectedModel='Gemini flash 2.0'
            tokenUsage={{ used: 0, total: 0}}
          />
        </aside>
      </div>
      {error && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-red-500/40 bg-red-950/90 px-4 py-2 text-sm text-red-200 shadow-xl">
          {error}
          <button className="ml-3 text-red-300 underline" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
    </div>
  );
}