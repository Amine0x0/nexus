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
    if (!creatingState) return;
    const trimmedName = tempName.trim();
    if (trimmedName) {
      try {
        const newNode = await onCreateItem({
          name: trimmedName,
          type: creatingState.type,
          parentId: creatingState.parentId,
        });
        setNodes(prev => [...prev, newNode]);
        const parentId = creatingState.parentId;
        if (parentId && creatingState.type === 'folder') {
          setExpandedFolders(prev => ({ ...prev, [parentId]: true }));
        }
      } catch (error) {
        onError(error instanceof Error ? error.message : 'Failed to create item');
      }
    }
    setCreatingState(null);
    setTempName('');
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
                  onClick={() => toggleFolder(node.id)}
                  className="flex items-center justify-between group px-2 py-1.5 rounded-lg hover:bg-slate-800/60 cursor-pointer text-slate-300 text-sm select-none"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ChevronRight size={14} className={`text-slate-500 shrink-0 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                    {isOpen ? (
                      <FolderOpen size={16} className="text-blue-400 shrink-0" />
                    ) : (
                      <Folder size={16} className="text-blue-400 shrink-0" />
                    )}
                    <span className="truncate">{node.name}</span>
                  </div>
                  
                  <div className="hidden group-hover:flex items-center gap-1">
                    <button 
                      title={t('notes.browser.newSubFolder', 'New Sub-folder')}
                      onClick={(e) => { e.stopPropagation(); startCreating(node.id, 'folder'); }}
                      className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white"
                    >
                      <FolderPlus size={14} />
                    </button>
                    <button 
                      title={t('notes.browser.newNote', 'New Note')}
                      onClick={(e) => { e.stopPropagation(); startCreating(node.id, 'note'); }}
                      className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white"
                    >
                      <Plus size={14} />
                    </button>
                    <button
                      title={t('notes.browser.deleteFolder', 'Delete Folder')}
                      onClick={(e) => { e.stopPropagation(); void handleDelete(node); }}
                      className="p-1 hover:bg-red-900/50 rounded text-slate-400 hover:text-red-300"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="pl-4 border-l border-slate-800/80 ml-3 mt-0.5 flex flex-col gap-0.5">
                    {renderTree(node.id)}
                  </div>
                )}
              </div>
            );
          }

          return (
            <div 
              key={node.id}
              onClick={() => onSelectNote(node.id)}
              className={`group flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-sm transition-colors select-none ${
                isActive ? 'bg-blue-600/20 text-white font-medium border border-blue-500/30' : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
              }`}
            >
              <FileText size={16} className={`shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
              <span className="truncate">{node.name}</span>
              <button
                title={t('notes.browser.deleteNote', 'Delete Note')}
                onClick={(e) => { e.stopPropagation(); void handleDelete(node); }}
                className="ml-auto hidden group-hover:block p-1 hover:bg-red-900/50 rounded text-slate-500 hover:text-red-300"
              >
                <Trash2 size={13} />
              </button>
            </div>
          );
        })}

        {isCreatingHere && (
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-[#0b0f19] border border-blue-500/50 text-sm mt-0.5">
            {creatingState.type === 'folder' ? (
              <Folder size={16} className="text-blue-400 shrink-0" />
            ) : (
              <FileText size={16} className="text-slate-400 shrink-0" />
            )}
            <input 
              ref={inputRef}
              type="text"
              placeholder={t('notes.enterName', `Enter ${creatingState.type} name...`)}
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleSaveNewItem}
              className="w-full bg-transparent text-slate-100 text-xs focus:outline-none"
            />
          </div>
        )}
      </>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#111625] border border-slate-800/80 rounded-xl p-3 text-slate-200">
      <div className="flex flex-col gap-2 mb-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono tracking-wider text-slate-400 uppercase">
            {t('notes.explorer', 'Explorer')}
          </span>
          <div className="flex items-center gap-1">
            <button 
              onClick={() => startCreating(null, 'folder')}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white flex items-center cursor-pointer"
              title={t('notes.newFolder', 'New Root Folder')}
            >
              <FolderPlus size={15} />
            </button>
            <button 
              onClick={() => startCreating(null, 'note')}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white flex items-center cursor-pointer"
              title={t('notes.newNote', 'New Root Note')}
            >
              <Plus size={15} />
            </button>
          </div>
        </div>

        <div className="relative flex items-center">
          <Search size={14} className="absolute left-2.5 text-slate-500" />
          <input 
            type="text"
            placeholder={t('notes.search', 'Search workspace...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0b0f19] border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-slate-700"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-0.5 min-h-0">
        {renderTree(null)}
      </div>
    </div>
  );
}