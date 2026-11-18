import { type CopilotResponse } from '../../types/study/copilot';

const AI_API_URL: string = "/api/study/aicopilot";
const CONVERSATIONS_API_URL = `${AI_API_URL}/conversations`;

export type CopilotConversation = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

export type SavedCopilotMessage = Pick<CopilotResponse, 'id' | 'sender' | 'content'> & {
  createdAt: string;
};

export type CopilotConversationWithMessages = CopilotConversation & {
  messages: SavedCopilotMessage[];
};

export type AiDailyUsage = {
  date: string;
  resetsAt: string;
  chatMessages: {
    used: number;
    limit: number;
    remaining: number;
  };
  roadmapGenerations: {
    used: number;
    limit: number;
    remaining: number;
  };
};

interface SendMessageOptions {
  input: string;
  userTagId: string;
  conversationId: string;
  messages: CopilotResponse[];
  noteContent?: string;
  contextNotes: { name: string; content?: string }[];
  onUpdateMessages: (updater: (prev: CopilotResponse[]) => CopilotResponse[]) => void;
  onAssistantMessageCreated: (message: CopilotResponse) => void;
}

async function getErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const error = await response.json() as { message?: string | string[] };
    if (error.message) {
      return Array.isArray(error.message) ? error.message.join(', ') : error.message;
    }
  } catch {
  }
  return fallback;
}

async function conversationRequest<T>(
  url: string,
  userTagId: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'x-user-tag': userTagId,
      ...init?.headers,
    },
  });
  if (!response.ok) {
    throw new Error(await getErrorMessage(response, `Conversation request failed (${response.status})`));
  }
  return await response.json() as T;
}

export function listCopilotConversations(userTagId: string): Promise<CopilotConversation[]> {
  return conversationRequest<CopilotConversation[]>(CONVERSATIONS_API_URL, userTagId);
}

export function getAiDailyUsage(userTagId: string): Promise<AiDailyUsage> {
  return conversationRequest<AiDailyUsage>(`${AI_API_URL}/usage`, userTagId);
}

export function createCopilotConversation(userTagId: string): Promise<CopilotConversation> {
  return conversationRequest<CopilotConversation>(CONVERSATIONS_API_URL, userTagId, {
    method: 'POST',
  });
}

export function getCopilotConversation(
  userTagId: string,
  conversationId: string,
): Promise<CopilotConversationWithMessages> {
  return conversationRequest<CopilotConversationWithMessages>(
    `${CONVERSATIONS_API_URL}/${encodeURIComponent(conversationId)}`,
    userTagId,
  );
}

export function appendCopilotMessages(
  userTagId: string,
  conversationId: string,
  messages: Pick<CopilotResponse, 'id' | 'sender' | 'content'>[],
): Promise<CopilotConversationWithMessages> {
  return conversationRequest<CopilotConversationWithMessages>(
    `${CONVERSATIONS_API_URL}/${encodeURIComponent(conversationId)}/messages`,
    userTagId,
    {
      method: 'POST',
      body: JSON.stringify({
        messages: messages.map(({ id, sender, content }) => ({ id, sender, content })),
      }),
    },
  );
}

export async function sendCopilotMessage({
  input,
  userTagId,
  conversationId,
  messages,
  noteContent,
  contextNotes,
  onUpdateMessages,
  onAssistantMessageCreated,
}: SendMessageOptions) {
  const userMessage: CopilotResponse = {
    id: crypto.randomUUID(),
    sender: 'user',
    content: input.trim(),
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };

  onUpdateMessages((prev) => [...prev, userMessage]);
  await appendCopilotMessages(userTagId, conversationId, [userMessage]);

  const response = await fetch(`${AI_API_URL}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-tag': userTagId },
    body: JSON.stringify({
      messages: [...messages, userMessage].map((message) => ({
        id: message.id,
        role: message.sender,
        parts: [{ type: 'text', text: message.content }],
      })),
      noteContent,
      contextNotes: contextNotes.map(({ name, content }) => ({ name, content })),
    }),
  });

  if (!response.ok) {
    let message = `Copilot request failed (${response.status})`;
    try {
      const error = await response.json() as { message?: string | string[] };
      if (error.message) {
        message = Array.isArray(error.message) ? error.message.join(', ') : error.message;
      }
    } catch {
    }
    throw new Error(message);
  }
  if (!response.body) throw new Error('Server returned an empty stream');

  const assistantMessage: CopilotResponse = {
    id: crypto.randomUUID(),
    sender: 'assistant',
    content: '',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
  
  onAssistantMessageCreated(assistantMessage);

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let assistantContent = '';

  const appendStreamText = (chunk: string) => {
    const lines = chunk.split(/\r?\n/);
    const data = lines
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .join('\n');

    if (!data || data === '[DONE]') return;

    let event: { type?: string; delta?: string; errorText?: string };
    try {
      event = JSON.parse(data) as typeof event;
    } catch {
      throw new Error('Copilot returned an invalid response.');
    }
    if (event.type === 'text-delta' && event.delta) {
      assistantContent += event.delta;
      onUpdateMessages((prev) => prev.map((message) => (
        message.id === assistantMessage.id
          ? { ...message, content: assistantContent }
          : message
      )));
    }
    if (event.type === 'error') {
      throw new Error(event.errorText || 'AI service is temporarily unavailable. Please try again later.');
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() ?? '';
      events.forEach(appendStreamText);
      if (done) break;
    }
    if (buffer) appendStreamText(buffer);
  } catch (streamError) {
    if (assistantContent) {
      await appendCopilotMessages(userTagId, conversationId, [{
        ...assistantMessage,
        content: assistantContent,
      }]);
    }
    throw streamError;
  }

  await appendCopilotMessages(userTagId, conversationId, [{
    ...assistantMessage,
    content: assistantContent,
  }]);
}