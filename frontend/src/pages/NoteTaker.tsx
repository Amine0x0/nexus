import { AiCopilot } from '../components/AiCopilot';
import NoteEditorPanel from '../components/NoteEditorPanel';

export function NoteTakerPage() {
  return (
    <div className="flex flex-col h-screen w-screen bg-[#0b0f19] text-slate-200 overflow-hidden font-sans">
      
      <header className="h-12 border-b border-slate-800/80 px-4 flex items-center justify-between shrink-0 bg-[#0e1320]">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-mono">STUDIO WORKSPACE</span>
          <h1 className="text-sm font-bold text-white ml-2">AI Note Taker Studio</h1>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="h-7 px-2 bg-slate-800/40 rounded border border-slate-700/50"></div>
          <div className="h-7 px-2 bg-slate-800/40 rounded border border-slate-700/50"></div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0 overflow-hidden p-3 gap-3">
        
        <aside className="w-64 shrink-0 flex flex-col gap-3 min-h-0">
          <div className="flex-1 bg-[#111625] border border-slate-800/80 rounded-xl p-3">
          </div>
          <div className="h-48 bg-[#111625] border border-slate-800/80 rounded-xl p-3 shrink-0">
          </div>
        </aside>

        <main className="flex-1 bg-[#111625] border border-slate-800/80 rounded-xl p-4 min-w-0 flex flex-col overflow-hidden">
          <NoteEditorPanel/>
        </main>

        <aside className="w-95 shrink-0 h-full flex flex-col min-h-0 bg-[#111625] border border-slate-800/80 rounded-xl overflow-hidden">
          <AiCopilot 
            activeNoteId='6767'
            selectedModel='Gemini flash 2.0'
            tokenUsage={{ used: 0, total: NaN}}
          />
        </aside>

      </div>
    </div>
  );
}