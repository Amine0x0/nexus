import { useState } from 'react';
import { AiCopilot } from '../components/AiCopilot';
import NoteEditorPanel from '../components/NoteEditorPanel';
import { NoteBrowser, type FileNode } from '../components/NoteBrowser';
export function NoteTakerPage() {
  const [activeNoteId, setActiveNoteId] = useState<string | null>('1-1');

  const [nodes, setNodes] = useState<FileNode[]>([
    { id: '1', name: 'Distributed Systems', type: 'folder', parentId: null },
    { id: '1-1', name: '01_raft_consensus.md', type: 'note', parentId: '1', content: '# Raft Consensus\n\nLeader election notes...' },
    { id: '2', name: 'Kernel & eBPF', type: 'folder', parentId: null },
    { id: '2-1', name: 'Tracing', type: 'folder', parentId: '2' },
    { id: '2-1-1', name: 'xdp_packets.md', type: 'note', parentId: '2-1', content: '# XDP details...' },
  ]);

  const activeNote = nodes.find(n => n.id === activeNoteId);

  const handleUpdateContent = (newContent: string) => {
    if (!activeNoteId) return;
    setNodes(prev => prev.map(n => n.id === activeNoteId ? { ...n, content: newContent } : n));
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
          <h1 className="text-sm font-bold text-white ml-2">AI Note-Taker Studio</h1>
        </div>
      </header>

      <div className="flex flex-1 min-h-0 overflow-hidden p-3 gap-3">
        {/* Left Sidebar */}
        <aside className="w-80 shrink-0 flex flex-col gap-3 min-h-0">
          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            <NoteBrowser 
              activeNoteId={activeNoteId}
              onSelectNote={setActiveNoteId}
              nodes={nodes}
              setNodes={setNodes}
            />
          </div>
          <div className="h-52 bg-[#111625] border border-slate-800/80 rounded-xl p-3 shrink-0 flex flex-col">
          </div>
        </aside>

        <main className="flex-1 bg-[#111625] border border-slate-800/80 rounded-xl p-4 min-w-0 flex flex-col overflow-hidden shadow-2xl">
        <NoteEditorPanel 
          activeNote={activeNote}
          onUpdateContent={handleUpdateContent}
        />
        </main>

        <aside className="w-[400px] shrink-0 flex flex-col min-h-0 bg-[#111625] border border-slate-800/80 rounded-xl overflow-hidden shadow-xl">
          <AiCopilot 
            activeNoteId={activeNoteId || 'none'}
            selectedModel='Gemini flash 2.0'
            tokenUsage={{ used: 0, total: 0}}
          />
        </aside>
      </div>
    </div>
  );
}