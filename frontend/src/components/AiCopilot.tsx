import { useState } from 'react';
import { type CopilotResponse } from '../types/copilot';

export function AiCopilot({ activeNoteId }: { activeNoteId?: string }) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<CopilotResponse[]>([]);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: CopilotResponse = {
      id: crypto.randomUUID(),
      sender: 'user',
      content: input,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:3000/api/copilot/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: input,
          noteId: activeNoteId,
        }),
      });

      if (!response.ok) throw new Error(`Server returned ${response.status}`);

      const data: CopilotResponse = await response.json();
      setMessages((prev) => [...prev, data]);
    } catch (err: any) {
      setError('Failed to connect to Copilot service');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <aside className="w-full h-full bg-[#111625] text-slate-200 border-l border-slate-800 flex flex-col justify-between overflow-hidden">
      <header className="p-4 border-b border-slate-800 flex justify-between items-center shrink-0">
        <h2 className="text-sm font-semibold text-white">Nexus Copilot</h2>
        <span className="text-xs text-slate-400">Context: {activeNoteId || 'Global'}</span>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
        {messages.map((msg) => (
          <div key={msg.id} className="space-y-2">
            <div className={`p-3 rounded-lg text-xs ${msg.sender === 'user' ? 'bg-indigo-600 text-white ml-auto max-w-[80%]' : 'bg-slate-900 border border-slate-800 text-slate-200'}`}>
              <p>{msg.content}</p>
            </div>

            {msg.partitions?.map((part, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg border text-xs ${
                  part.type === 'minority'
                    ? 'bg-red-950/20 border-red-500/30 text-red-300'
                    : 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                }`}
              >
                <div className="font-semibold">{part.title}</div>
                <p className="text-slate-400 text-[11px] mt-1">{part.description}</p>
              </div>
            ))}
          </div>
        ))}

        {isLoading && (
          <div className="text-xs text-slate-500 animate-pulse flex items-center gap-2">
            <span>✦</span> Copilot is processing context...
          </div>
        )}

        {error && (
          <div className="text-xs text-red-400 bg-red-950/40 p-2 rounded border border-red-800">
            Error: {error}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="p-4 border-t border-slate-800 shrink-0 bg-[#0e121e]"
      >
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-700/60 rounded-xl p-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Nexus anything..."
            className="flex-1 bg-transparent text-xs text-white outline-none"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-3 py-1 rounded-lg text-xs"
          >
            Send
          </button>
        </div>
      </form>
    </aside>
  );
}