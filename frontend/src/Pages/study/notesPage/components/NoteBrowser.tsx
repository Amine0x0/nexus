import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Folder, 
  FolderOpen, 
  FileText, 
  ChevronRight, 
  Search, 
  Plus, 
  FolderPlus,
  Trash2,
} from 'lucide-react';

export interface FileNode {
  id: string;
  name: string;
  type: 'folder' | 'note';
  parentId: string | null;
  content?: string;
}

interface NoteBrowserProps {
  activeNoteId: string | null;
  onSelectNote: (id: string) => void;
  nodes: FileNode[];
  setNodes: React.Dispatch<React.SetStateAction<FileNode[]>>;
  onCreateItem: (input: {
    name: string;
    type: FileNode['type'];
    parentId: string | null;
  }) => Promise<FileNode>;
  onDeleteItem: (node: FileNode) => Promise<void>;
  onError: (message: string) => void;
}

export function NoteBrowser({
  activeNoteId,
  onSelectNote,
  nodes = [],
  setNodes,
  onCreateItem,
  onDeleteItem,
  onError,
}: NoteBrowserProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  
  const [creatingState, setCreatingState] = useState<{ parentId: string | null; type: 'folder' | 'note' } | null>(null);
  const [tempName, setTempName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const savingNewItemRef = useRef(false);

  useEffect(() => {
    if (creatingState && inputRef.current) {
      inputRef.current.focus();
    }
  }, [creatingState]);

  const toggleFolder = (id: string) => {
    setExpandedFolders(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const startCreating = (parentId: string | null, type: 'folder' | 'note') => {
    if (parentId) {
      setExpandedFolders(prev => ({ ...prev, [parentId]: true }));
    }
    setCreatingState({ parentId, type });
    setTempName('');
  };

  const handleSaveNewItem = async () => {
    if (!creatingState || savingNewItemRef.current) return;
    savingNewItemRef.current = true;
    const targetState = creatingState;
    const trimmedName = tempName.trim();
    setCreatingState(null);
    setTempName('');
    try {
      if (trimmedName) {
        const newNode = await onCreateItem({
          name: trimmedName,
          type: targetState.type,
          parentId: targetState.parentId,
        });
        setNodes(prev => [...prev, newNode]);
        const parentId = targetState.parentId;
        if (parentId && targetState.type === 'folder') {
          setExpandedFolders(prev => ({ ...prev, [parentId]: true }));
        }
        if (newNode.type === 'note') {
          window.requestAnimationFrame(() => {
            const row = document.querySelector<HTMLElement>(`[data-note-id="${newNode.id}"]`);
            row?.focus();
          });
        }
      }
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Failed to create item');
    } finally {
      savingNewItemRef.current = false;
    }
  };

  const handleDelete = async (node: FileNode) => {
    if (!window.confirm(`Delete ${node.type} "${node.name}"?`)) return;
    try {
      await onDeleteItem(node);
      const idsToRemove = new Set<string>([node.id]);
      if (node.type === 'folder') {
        let changed = true;
        while (changed) {
          changed = false;
          nodes.forEach((candidate) => {
            if (candidate.parentId && idsToRemove.has(candidate.parentId) && !idsToRemove.has(candidate.id)) {
              idsToRemove.add(candidate.id);
              changed = true;
            }
          });
        }
      }
      setNodes(prev => prev.filter(candidate => !idsToRemove.has(candidate.id)));
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Failed to delete item');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveNewItem();
    } else if (e.key === 'Escape') {
      setCreatingState(null);
      setTempName('');
    }
  };

  const filteredNodes = useMemo(() => {
    const safeNodes = nodes || [];
    if (!searchQuery.trim()) return safeNodes;
    const lower = searchQuery.toLowerCase();
    return safeNodes.filter(node => node.name.toLowerCase().includes(lower));
  }, [nodes, searchQuery]);

  const renderTree = (parentId: string | null) => {
    const currentNodes = filteredNodes.filter(node => node.parentId === parentId);
    const isCreatingHere = creatingState?.parentId === parentId;
    if (currentNodes.length === 0 && !isCreatingHere && parentId !== null && searchQuery) return null;
    return (
      <>
        {currentNodes.map(node => {
          const isFolder = node.type === 'folder';
          const isOpen = expandedFolders[node.id] || searchQuery.trim() !== '';
          const isActive = activeNoteId === node.id;
          if (isFolder) {
            return (
              <div key={node.id} className="flex flex-col">
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={isOpen}
                  onClick={() => toggleFolder(node.id)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleFolder(node.id);
                    }
                  }}
                  className="flex items-center justify-between group px-2 py-1.5 rounded-lg hover:bg-surface-container-high cursor-pointer text-on-surface-variant text-sm select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ChevronRight size={14} className={`text-text-muted shrink-0 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                    {isOpen ? (
                      <FolderOpen size={16} className="text-primary shrink-0" />
                    ) : (
                      <Folder size={16} className="text-primary shrink-0" />
                    )}
                    <span className="truncate">{node.name}</span>
                  </div>

                  <div className="flex md:hidden md:group-hover:flex group-focus-within:flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={t('notes.browser.newSubFolder', 'New Sub-folder')}
                      title={t('notes.browser.newSubFolder', 'New Sub-folder')}
                      onClick={(e) => { e.stopPropagation(); startCreating(node.id, 'folder'); }}
                      className="p-1 hover:bg-surface-container-high rounded text-text-muted hover:text-text-main"
                    >
                      <FolderPlus size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={t('notes.browser.newNote', 'New Note')}
                      title={t('notes.browser.newNote', 'New Note')}
                      onClick={(e) => { e.stopPropagation(); startCreating(node.id, 'note'); }}
                      className="p-1 hover:bg-surface-container-high rounded text-text-muted hover:text-text-main"
                    >
                      <Plus size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={t('notes.browser.deleteFolder', 'Delete Folder')}
                      title={t('notes.browser.deleteFolder', 'Delete Folder')}
                      onClick={(e) => { e.stopPropagation(); void handleDelete(node); }}
                      className="p-1 hover:bg-error-container/50 rounded text-text-muted hover:text-error"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="pl-4 border-l border-outline ml-3 mt-0.5 flex flex-col gap-0.5">
                    {renderTree(node.id)}
                  </div>
                )}
              </div>
            );
          }

          return (
            <div
              key={node.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectNote(node.id)}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectNote(node.id);
                }
              }}
              className={`group flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-sm transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isActive ? 'bg-primary/15 text-text-main font-medium border border-primary/30' : 'text-text-muted hover:bg-surface-container-high/60 hover:text-on-surface'
              }`}
              data-note-id={node.id}
            >
              <FileText size={16} className={`shrink-0 ${isActive ? 'text-primary' : 'text-text-muted'}`} />
              <span className="truncate">{node.name}</span>
              <button
                type="button"
                aria-label={t('notes.browser.deleteNote', 'Delete Note')}
                title={t('notes.browser.deleteNote', 'Delete Note')}
                onClick={(e) => { e.stopPropagation(); void handleDelete(node); }}
                className="ml-auto block md:hidden md:group-hover:block group-focus-within:block p-1 hover:bg-error-container/50 rounded text-text-muted hover:text-error"
              >
                <Trash2 size={13} />
              </button>
            </div>
          );
        })}

        {isCreatingHere && (
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-bg-main border border-primary/50 text-sm mt-0.5">
            {creatingState.type === 'folder' ? (
              <Folder size={16} className="text-primary shrink-0" />
            ) : (
              <FileText size={16} className="text-text-muted shrink-0" />
            )}
            <input 
              ref={inputRef}
              type="text"
              placeholder={t('notes.enterName', `Enter ${creatingState.type} name...`)}
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleSaveNewItem}
              className="w-full bg-transparent text-on-surface text-xs focus:outline-none"
            />
          </div>
        )}
      </>
    );
  };

  return (
    <div className="flex flex-col h-full bg-bg-surface border border-outline rounded-xl p-3 text-on-surface">
      <div className="flex flex-col gap-2 mb-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono tracking-wider text-text-muted uppercase">
            {t('notes.explorer', 'Explorer')}
          </span>
          <div className="flex items-center gap-1">
            <button 
              onClick={() => startCreating(null, 'folder')}
              className="p-1.5 hover:bg-surface-container-high rounded-lg text-text-muted hover:text-text-main flex items-center cursor-pointer"
              title={t('notes.newFolder', 'New Root Folder')}
            >
              <FolderPlus size={15} />
            </button>
            <button 
              onClick={() => startCreating(null, 'note')}
              className="p-1.5 hover:bg-surface-container-high rounded-lg text-text-muted hover:text-text-main flex items-center cursor-pointer"
              title={t('notes.newNote', 'New Root Note')}
            >
              <Plus size={15} />
            </button>
          </div>
        </div>

        <div className="relative flex items-center">
          <Search size={14} className="absolute left-2.5 text-text-muted" />
          <input 
            type="text"
            placeholder={t('notes.search', 'Search workspace...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-bg-main border border-outline rounded-lg pl-8 pr-3 py-1.5 text-xs text-on-surface focus:outline-none focus:border-outline"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-0.5 min-h-0">
        {renderTree(null)}
      </div>
    </div>
  );
}