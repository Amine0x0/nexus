import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AiCopilot } from './components/AiCopilot';
import NoteEditorPanel from './components/NoteEditorPanel';
import { NoteBrowser, type FileNode } from './components/NoteBrowser';
import { NoteGraph } from './components/NoteGraph';
import { createNote, deleteNote, getNotes, updateNote } from '../../../api/study/NotesApi';
import { useAuth } from '../../../context/auth/AuthContext';

interface NotesCopilotContext {
  isNotesCopilotOpen: boolean;
  onToggleNotesCopilot: () => void;
  onCloseNotesCopilot: () => void;
}

export function NoteTakerPage() {
  const { t } = useTranslation();
  const { isNotesCopilotOpen, onToggleNotesCopilot, onCloseNotesCopilot } = useOutletContext<NotesCopilotContext>();
  const { user, loading } = useAuth();
  const [debugUserTagId, setDebugUserTagId] = useState('');
  const [activeUserTagId, setActiveUserTagId] = useState<string | null>(null);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [mobilePanel, setMobilePanel] = useState<'notes' | 'editor' | 'copilot'>('editor');
  const [nodes, setNodes] = useState<FileNode[]>([]);
  const [error, setError] = useState<string | null>(null);
  const saveTimers = useRef<Record<string, number>>({});
  const activeNote = nodes.find(n => n.id === activeNoteId);
  const userTagId = user?.userTagId ?? activeUserTagId;

  useEffect(() => {
    if (!userTagId) return;

    setNodes([]);
    setActiveNoteId(null);
    void getNotes(userTagId)
      .then((loadedNodes) => {
        setNodes(loadedNodes);
        setActiveNoteId(loadedNodes.find(node => node.type === 'note')?.id ?? null);
      })
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load notes');
      });
  }, [userTagId]);

  useEffect(() => {
    const timers = saveTimers.current;
    return () => {
      Object.values(timers).forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  const handleUpdateContent = (newContent: string) => {
    if (!activeNoteId || !userTagId) return;
    const targetNoteId = activeNoteId;
    setNodes(prev => prev.map(n => n.id === targetNoteId ? { ...n, content: newContent } : n));
    window.clearTimeout(saveTimers.current[targetNoteId]);
    saveTimers.current[targetNoteId] = window.setTimeout(() => {
      void updateNote(targetNoteId, userTagId, { type: 'note', content: newContent }).catch(
        (saveError: unknown) => {
          setError(saveError instanceof Error ? saveError.message : 'Failed to save note');
        },
      );
    }, 400);
  };

  const createNode = async (input: {
    name: string;
    type: FileNode['type'];
    parentId: string | null;
  }) => {
    if (!userTagId) throw new Error('You must be signed in to create notes');

    const createdNode = await createNote(input, userTagId);
    setActiveNoteId(createdNode.type === 'note' ? createdNode.id : activeNoteId);
    return createdNode;
  };

  const deleteNode = async (node: FileNode) => {
    if (!userTagId) throw new Error('You must be signed in to delete notes');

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

    await deleteNote(node, userTagId);
    if (activeNoteId && deletedIds.has(activeNoteId)) {
      setActiveNoteId(null);
    }
  };

  const handleDebugUserSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const tag = debugUserTagId.trim();
    if (!tag) return;
    setActiveUserTagId(tag);
    setError(null);
  };

  if (loading) return null;
  if (!userTagId) {
    return (
      <main className="flex h-full min-h-0 items-center justify-center bg-bg-main px-4 text-on-surface">
        <form
          onSubmit={handleDebugUserSubmit}
          className="w-full max-w-md rounded-xl border border-outline bg-bg-surface p-6"
        >
          <h1 className="text-lg font-semibold text-text-main">{t('notes.testUser', 'Study notes test user')}</h1>
          <p className="mt-2 text-sm text-text-muted">
            {t('notes.testUserDesc', 'Enter a user tag that has been synchronized into the study database.')}
          </p>
          <label className="mt-5 block text-xs font-medium uppercase tracking-wide text-text-muted" htmlFor="debug-user-tag">
            {t('notes.userTag', 'User tag')}
          </label>
          <input
            id="debug-user-tag"
            value={debugUserTagId}
            onChange={(event) => setDebugUserTagId(event.target.value)}
            className="mt-2 w-full rounded-lg border border-outline-variant bg-bg-main px-3 py-2 text-sm text-text-main outline-none focus:border-primary"
            placeholder="local-debug-user"
            autoFocus
          />
          <button
            type="submit"
            className="mt-4 rounded-lg bg-primary-container px-4 py-2 text-sm font-medium text-on-primary-container transition hover:bg-primary hover:text-on-primary"
          >
            {t('notes.loadNotes', 'Load notes')}
          </button>
        </form>
      </main>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-bg-main font-sans text-on-surface">
      <nav className="grid shrink-0 grid-cols-3 gap-1 border-b border-outline bg-bg-surface p-1 lg:hidden" aria-label={t('notes.workspaceNavigation', 'Notes workspace panels')}>
        {([
          ['notes', t('notes.notesPanel', 'Notes')],
          ['editor', t('notes.editorPanel', 'Editor')],
          ['copilot', t('notes.copilotPanel', 'AI Copilot')],
        ] as const).map(([panel, label]) => (
          <button
            key={panel}
            type="button"
            aria-pressed={mobilePanel === panel}
            onClick={() => {
              setMobilePanel(panel);
              if (panel === 'copilot' && !isNotesCopilotOpen) onToggleNotesCopilot();
            }}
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
      <div className="flex flex-1 min-h-0 overflow-hidden gap-2 p-2 sm:gap-4 sm:p-5">
        <aside className={`min-h-0 w-full flex-1 shrink-0 flex-col gap-3 lg:flex lg:w-80 lg:flex-none lg:gap-7 ${mobilePanel === 'notes' ? 'flex' : 'hidden'}`}>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <NoteBrowser 
              activeNoteId={activeNoteId}
              onSelectNote={(id) => {
                setActiveNoteId(id);
                setMobilePanel('editor');
              }}
              nodes={nodes}
              setNodes={setNodes}
              onCreateItem={createNode}
              onDeleteItem={deleteNode}
              onError={setError}
            />
          </div>
          <div className="h-40 shrink-0 lg:h-80">
            <NoteGraph
              nodes={nodes}
              activeNoteId={activeNoteId}
              onSelectNote={setActiveNoteId}
            />
          </div>
        </aside>
        <main className={`min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-outline bg-bg-surface p-3 sm:p-5 lg:flex ${mobilePanel === 'editor' ? 'flex' : 'hidden'}`}>
          <NoteEditorPanel 
            activeNote={activeNote}
            onUpdateContent={handleUpdateContent}
          />
        </main>
        <aside
          className={`min-h-0 w-full shrink-0 flex-col overflow-hidden rounded-xl border border-outline bg-bg-surface lg:w-100 ${
            isNotesCopilotOpen
              ? `flex-1 lg:flex-none lg:flex ${mobilePanel === 'copilot' ? 'flex' : 'hidden'}`
                : `flex-1 lg:flex-none ${mobilePanel === 'copilot' ? 'flex' : 'hidden'} lg:hidden`
          }`}
          id="notes-copilot"
        >
          <AiCopilot
            userTagId={userTagId}
            noteContent={activeNote?.content}
            notes={nodes.filter((node) => node.type === 'note')}
            profileAvatarUrl={user?.avatarUrl}
            profileName={user?.username}
            selectedModel='openrouter/auto'
            onClose={() => {
              onCloseNotesCopilot();
              setMobilePanel('editor');
            }}
          />
        </aside>
      </div>
      {error && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-error/40 bg-error-container/90 px-4 py-2 text-sm text-on-error-container">
          {error}
          <button className="ml-3 text-error underline" onClick={() => setError(null)}>{t('common.dismiss', 'Dismiss')}</button>
        </div>
      )}
    </div>
  );
}