import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, X, ChevronDown, Plus } from 'lucide-react';
import { type CopilotResponse } from '../../../../types/study/copilot';
import {
  createCopilotConversation,
  getAiDailyUsage,
  getCopilotConversation,
  listCopilotConversations,
  sendCopilotMessage,
  type AiDailyUsage,
  type CopilotConversation,
} from '../../../../api/study/AiCopilotApi';

interface CopilotNote {
  id: string;
  name: string;
  content?: string;
}

interface AiCopilotProps {
  userTagId?: string;
  activeNoteId?: string;
  noteContent?: string;
  notes: CopilotNote[];
  profileAvatarUrl?: string | null;
  profileName?: string;
  selectedModel?: string;
  notesLoading?: boolean;
  notesError?: string | null;
  onClose?: () => void;
}

export function AiCopilot({ 
  userTagId,
  noteContent,
  notes,
  profileAvatarUrl,
  profileName,
  selectedModel = 'Claude 3.5 Sonnet', 
  notesLoading = false,
  notesError,
  onClose,
}: AiCopilotProps) {
  const { t } = useTranslation();
  const createWelcomeMessage = () => ({
    id: 'welcome-message',
    sender: 'assistant' as const,
    content: t('notes.copilot.welcome', "Hello, I'm Nexus. How can I help you?"),
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });
  const [input, setInput] = useState('');
  const [contextNoteIds, setContextNoteIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isConversationLoading, setIsConversationLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isConversationDropdownOpen, setIsConversationDropdownOpen] = useState(false);
  const [conversations, setConversations] = useState<CopilotConversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [dailyUsage, setDailyUsage] = useState<AiDailyUsage | null>(null);
  const [messages, setMessages] = useState<CopilotResponse[]>(() => [createWelcomeMessage()]);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const conversationDropdownRef = useRef<HTMLDivElement>(null);
  const activeConversation = conversations.find((conversation) => conversation.id === conversationId);
  const contextNotes = notes.filter((note) => contextNoteIds.includes(note.id));
  const availableNotes = notes.filter((note) => !contextNoteIds.includes(note.id));

  useEffect(() => {
    if (!userTagId) {
      setConversations([]);
      setConversationId(null);
      setDailyUsage(null);
      setMessages([createWelcomeMessage()]);
      setIsConversationLoading(false);
      return;
    }

    let cancelled = false;
    setConversations([]);
    setConversationId(null);
    setMessages([createWelcomeMessage()]);
    setDailyUsage(null);
    setContextNoteIds([]);
    setIsConversationLoading(true);
    setError(null);
    void Promise.all([
      listCopilotConversations(userTagId),
      getAiDailyUsage(userTagId),
    ])
      .then(async ([loadedConversations, usage]) => {
        if (cancelled) return;
        setDailyUsage(usage);
        setConversations(loadedConversations);
        const latest = loadedConversations[0];
        if (!latest) {
          setConversationId(null);
          setMessages([createWelcomeMessage()]);
          return;
        }

        const conversation = await getCopilotConversation(userTagId, latest.id);
        if (cancelled) return;
        setConversationId(conversation.id);
        setMessages(conversation.messages.length
          ? conversation.messages.map((message) => ({
            ...message,
            timestamp: new Date(message.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
          }))
          : [createWelcomeMessage()]);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : t('notes.copilot.errLoadConversations', 'Failed to load conversations'));
        }
      })
      .finally(() => {
        if (!cancelled) setIsConversationLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userTagId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [input]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (
        conversationDropdownRef.current &&
        !conversationDropdownRef.current.contains(event.target as Node)
      ) {
        setIsConversationDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        textareaRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading || isConversationLoading || !userTagId) return;
    if (dailyUsage?.chatMessages.remaining === 0) {
      setError(t('notes.copilot.dailyChatLimit', 'You have reached today’s chat message limit.'));
      return;
    }

    const prompt = input.trim();
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    
    setIsLoading(true);
    setError(null);

    try {
      let activeConversationId = conversationId;
      if (!activeConversationId) {
        const conversation = await createCopilotConversation(userTagId);
        activeConversationId = conversation.id;
        setConversationId(conversation.id);
        setConversations((current) => [conversation, ...current]);
      }

      const newTitle = prompt.slice(0, 60);
      setConversations((current) => current.map((conversation) => (
        conversation.id === activeConversationId && conversation.title === 'New conversation'
          ? { ...conversation, title: newTitle }
          : conversation
      )));
      await sendCopilotMessage({
        input: prompt,
        userTagId,
        conversationId: activeConversationId,
        messages,
        noteContent,
        contextNotes,
        onUpdateMessages: setMessages,
        onAssistantMessageCreated: (msg) => setMessages((prev) => [...prev, msg]),
      });
      const latestConversations = await listCopilotConversations(userTagId);
      setConversations(latestConversations);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t('notes.copilot.errConnect', 'Failed to connect to Copilot service'));
    } finally {
      try {
        setDailyUsage(await getAiDailyUsage(userTagId));
      } catch (usageError) {
        if (usageError instanceof Error) {
          setError((current) => current ?? usageError.message);
        }
      }
      setIsLoading(false);
    }
  };

  const handleCreateConversation = async () => {
    if (!userTagId || isConversationLoading || isLoading) return;
    setIsConversationLoading(true);
    setError(null);
    try {
      const conversation = await createCopilotConversation(userTagId);
      setConversations((current) => [conversation, ...current]);
      setConversationId(conversation.id);
      setIsConversationDropdownOpen(false);
      setMessages([createWelcomeMessage()]);
      setContextNoteIds([]);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : t('notes.copilot.errCreateConversation', 'Failed to create conversation'));
    } finally {
      setIsConversationLoading(false);
    }
  };

  const handleSelectConversation = async (selectedId: string) => {
    if (!userTagId || !selectedId || selectedId === conversationId || isConversationLoading || isLoading) {
      return;
    }
    setIsConversationLoading(true);
    setError(null);
    try {
      const conversation = await getCopilotConversation(userTagId, selectedId);
      setConversationId(conversation.id);
      setIsConversationDropdownOpen(false);
      setMessages(conversation.messages.length
        ? conversation.messages.map((message) => ({
          ...message,
          timestamp: new Date(message.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        }))
        : [createWelcomeMessage()]);
      setContextNoteIds([]);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('notes.copilot.errOpenConversation', 'Failed to open conversation'));
    } finally {
      setIsConversationLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <aside className="w-full h-full bg-bg-surface text-on-surface flex flex-col justify-between overflow-hidden font-sans select-none">
      <header className="p-4 flex flex-col gap-3 shrink-0 bg-bg-surface/90 backdrop-blur-md">
        <div className="flex w-full items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-surface-container-lowest p-1">
              <img alt="NexusCampus logo" className="h-full w-full object-contain" src="/logoNexus.png" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-on-surface tracking-tight">
                {t('notes.copilot.title', 'Nexus Copilot')}
              </h2>
            </div>
          </div>
          <button
            aria-label={t('notes.copilot.newConversation', 'New conversation')}
            className="ml-auto flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
            disabled={!userTagId || isConversationLoading || isLoading}
            onClick={() => void handleCreateConversation()}
            title={t('notes.copilot.newConversation', 'New conversation')}
            type="button"
          >
            <Plus size={14} />
            <span>{t('notes.copilot.newChat', 'New chat')}</span>
          </button>
          {onClose && (
            <button
              aria-label={t('notes.copilot.close', 'Close Copilot')}
              className="shrink-0 p-2 text-text-muted transition-colors hover:bg-surface-container-high hover:text-text-main"
              onClick={onClose}
              type="button"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="relative" ref={conversationDropdownRef}>
          <button
            aria-expanded={isConversationDropdownOpen}
            aria-haspopup="listbox"
            className="flex w-full items-center gap-2 rounded-lg border border-outline bg-bg-main px-3 py-2 text-left text-xs text-on-surface transition-colors hover:border-primary/50 hover:bg-surface-container-high/50 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={!userTagId || isConversationLoading || isLoading}
            onClick={() => setIsConversationDropdownOpen((open) => !open)}
            type="button"
          >
            <span className="min-w-0 flex-1 truncate font-medium">
              {isConversationLoading
                ? t('notes.copilot.loadingConversations', 'Loading conversations…')
                : activeConversation?.title ?? t('notes.copilot.selectConversation', 'Select a conversation')}
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`shrink-0 text-text-muted transition-transform ${isConversationDropdownOpen ? 'rotate-180' : ''}`}
              size={14}
            />
          </button>
          {isConversationDropdownOpen && (
            <div
              aria-label={t('notes.copilot.conversationHistory', 'Conversation history')}
              className="absolute left-0 right-0 top-full z-50 mt-1 max-h-40 overflow-y-auto rounded-lg border border-outline bg-bg-surface p-1 shadow-xl"
              role="listbox"
            >
              {conversations.length > 0 ? conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  aria-selected={conversation.id === conversationId}
                  className={`w-full truncate rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                    conversation.id === conversationId
                      ? 'bg-primary/15 font-medium text-primary'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                  }`}
                  onClick={() => void handleSelectConversation(conversation.id)}
                  role="option"
                  type="button"
                >
                  {conversation.title}
                </button>
              )) : (
                <p className="px-2.5 py-2 text-xs text-text-muted">
                  {t('notes.copilot.noConversations', 'No saved conversations yet.')}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between bg-surface-container-lowest/60 px-3 py-1.5 text-[11px]">
          <div className="flex items-center gap-2 text-on-surface-variant">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="font-medium text-on-surface">{selectedModel}</span>
          </div>
          {dailyUsage && (
            <span
              className="text-[10px] text-text-muted"
              title={t('notes.copilot.dailyUsageTooltip', '{{used}}/{{limit}} messages used. Resets {{resetsAt}}.', {
                used: dailyUsage.chatMessages.used,
                limit: dailyUsage.chatMessages.limit,
                resetsAt: new Date(dailyUsage.resetsAt).toLocaleString(),
              })}
            >
              {t('notes.copilot.dailyMessagesLeft', '{{count}}/{{limit}} messages left today', {
                count: dailyUsage.chatMessages.remaining,
                limit: dailyUsage.chatMessages.limit,
              })}
            </span>
          )}
        </div>
      </header>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-6 min-h-0 scrollbar-none [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {messages.map((msg) => (
          <div key={msg.id} className="space-y-3">
            {msg.sender === 'user' ? (
              <div className="flex justify-end gap-2.5 items-start">
                <div className="bg-surface-container-high p-4 max-w-[85%] space-y-2 border border-outline">
                  <p className="text-xs text-on-surface leading-relaxed wrap-break-word whitespace-pre-wrap">
                    {msg.content}
                  </p>
                  {msg.timestamp && (
                    <div className="text-[10px] text-text-muted text-right font-mono">{msg.timestamp}</div>
                  )}
                </div>
                <div
                  className="relative mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-container-high text-[11px] font-semibold text-on-surface"
                  title={profileName || t('notes.copilot.yourProfile', 'Your profile')}
                >
                  <span>{profileName?.trim().charAt(0).toUpperCase() || 'Y'}</span>
                  {profileAvatarUrl && (
                    <img
                      alt={profileName ? t('notes.copilot.userProfileAlt', "{{name}}'s profile", { name: profileName }) : t('notes.copilot.yourProfile', 'Your profile')}
                      className="absolute inset-0 h-full w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none';
                      }}
                      src={profileAvatarUrl}
                    />
                  )}
                </div>
              </div>
            ) : (
              <div className="flex gap-3 items-start">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center bg-surface-container-lowest p-1">
                  <img alt="NexusCampus logo" className="h-full w-full object-contain" src="/logoNexus.png" />
                </div>

                <div className="flex-1 space-y-3 max-w-[90%]">
                  <div className="bg-surface-container/40 p-4 space-y-4">
                    {msg.content ? (
                      <p className="text-xs text-on-surface leading-relaxed wrap-break-word whitespace-pre-wrap">
                        {msg.content}
                        {isLoading && msg.id === messages[messages.length - 1]?.id && (
                          <span aria-hidden="true" className="ml-0.5 animate-pulse text-secondary">▍</span>
                        )}
                      </p>
                    ) : isLoading ? (
                      <div aria-label={t('notes.copilot.thinkingStatus', 'Nexus is thinking')} className="flex items-center gap-2 text-xs text-on-surface-variant" role="status">
                        <span>{t('notes.copilot.thinking', 'Thinking')}</span>
                        <span className="flex items-center gap-1">
                          <span className="h-1 w-1 animate-bounce rounded-full bg-secondary" />
                          <span className="h-1 w-1 animate-bounce rounded-full bg-secondary [animation-delay:120ms]" />
                          <span className="h-1 w-1 animate-bounce rounded-full bg-secondary [animation-delay:240ms]" />
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs text-text-muted">{t('notes.copilot.noResponse', 'No response received.')}</p>
                    )}

                    {msg.partitions?.map((part, idx) => (
                      <div
                        key={idx}
                        className={`p-3.5 text-xs space-y-1.5 transition-all ${
                          part.type === 'minority'
                            ? 'bg-error-container/20 text-error'
                            : 'bg-secondary-container/20 text-secondary'
                        }`}
                      >
                        <div className="font-medium text-on-surface">
                          {part.title}
                        </div>
                        {part.description && (
                          <p className="text-text-muted text-[11px] leading-relaxed wrap-break-word">
                            {part.description}
                          </p>
                        )}
                      </div>
                    ))}

                  </div>
                </div>
              </div>
            )}
          </div>
        ))}

        {isLoading && messages[messages.length - 1]?.sender !== 'assistant' && (
          <div aria-label={t('notes.copilot.thinkingStatus', 'Nexus is thinking')} className="flex items-center gap-2 text-xs text-on-surface-variant bg-surface-container/40 p-3 w-fit" role="status">
            <span>{t('notes.copilot.thinking', 'Thinking')}</span>
            <span className="flex items-center gap-1">
              <span className="h-1 w-1 animate-bounce rounded-full bg-secondary" />
              <span className="h-1 w-1 animate-bounce rounded-full bg-secondary [animation-delay:120ms]" />
              <span className="h-1 w-1 animate-bounce rounded-full bg-secondary [animation-delay:240ms]" />
            </span>
          </div>
        )}

        {error && (
          <div className="text-xs text-error bg-error-container/30 p-3">
            {t('common.error', 'Error')}: {error}
          </div>
        )}
      </div>

      <footer className="p-4 shrink-0 bg-bg-main space-y-2">
        <div className="space-y-2">
          <div className="relative" ref={dropdownRef}>
            <div className="flex items-center gap-2">
              <FileText size={13} className="text-text-muted shrink-0" />
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="min-w-0 flex-1 flex items-center justify-between bg-surface-container-low px-3 py-1.5 text-[11px] text-text-muted hover:bg-surface-container-high transition-colors outline-none cursor-pointer"
              >
                <span className="truncate">{t('notes.copilot.referenceNote', 'Reference a note...')}</span>
                <ChevronDown size={13} className={`text-text-muted transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {isDropdownOpen && (
              <div className="absolute bottom-full mb-1 left-5 right-0 max-h-48 overflow-y-auto bg-surface-container-low border border-outline z-50 p-1 space-y-0.5 scrollbar-none">
                {notesLoading ? (
                  <div className="px-3 py-2 text-[11px] text-text-muted text-center">
                    {t('notes.copilot.loadingNotes', 'Loading notes...')}
                  </div>
                ) : notesError ? (
                  <div className="px-3 py-2 text-[11px] text-error text-center">
                    {notesError}
                  </div>
                ) : availableNotes.length === 0 ? (
                  <div className="px-3 py-2 text-[11px] text-text-muted text-center font-mono">
                    {t('notes.copilot.noNotesAvailable', 'No notes available')}
                  </div>
                ) : (
                  availableNotes.map((note) => (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => {
                        setContextNoteIds((current) => [...current, note.id]);
                        setIsDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-[11px] text-on-surface-variant hover:bg-primary/15 hover:text-primary transition-colors truncate flex items-center gap-2 cursor-pointer"
                    >
                      <FileText size={11} className="text-text-muted shrink-0" />
                      <span className="truncate">{note.name}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {contextNotes.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pl-5">
              {contextNotes.map((note) => (
                <span key={note.id} className="flex items-center gap-1 bg-primary/10 px-2 py-1 text-[10px] text-primary">
                  {note.name}
                  <button
                    type="button"
                    onClick={() => setContextNoteIds((current) => current.filter((id) => id !== note.id))}
                    className="text-primary hover:text-text-main cursor-pointer"
                    aria-label={t('notes.copilot.removeNoteContext', 'Remove {{name}} from context', { name: note.name })}
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-end gap-2 bg-surface-container-low p-2.5 transition-colors">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('notes.copilot.askPlaceholder', 'Ask Copilot anything...')}
            className="flex-1 bg-transparent text-xs text-on-surface placeholder:text-text-muted outline-none px-1 resize-none max-h-40 overflow-y-auto scrollbar-none [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden leading-relaxed"
            disabled={
              isLoading ||
              isConversationLoading ||
              !userTagId ||
              dailyUsage?.chatMessages.remaining === 0
            }
          />
          <button
            type="button"
            onClick={handleSendMessage}
            disabled={
              isLoading ||
              isConversationLoading ||
              !userTagId ||
              dailyUsage?.chatMessages.remaining === 0 ||
              !input.trim()
            }
            className="bg-primary-container hover:bg-primary disabled:opacity-40 text-on-primary-container hover:text-on-primary p-2 transition-all border border-outline shrink-0 mb-0.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" />
            </svg>
          </button>
        </div>

      </footer>
    </aside>
  );
}