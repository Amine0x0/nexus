import { Injectable } from '@nestjs/common';
import { convertToModelMessages, streamText, UIMessage } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';

const openRouter = createOpenAI({
  apiKey: process.env.OPENROUTER_API_KEY ?? process.env.OPENAI_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
  headers: {
    'HTTP-Referer': 'http://localhost:5173',
    'X-Title': 'Transcendance Copilot',
  },
});

@Injectable()
export class ChatService {
  async streamChatResponse(messages: UIMessage[], noteContent?: string) {
    const noteContext = noteContent?.trim()
      ? `\n\nThe user is currently editing this note. Use it as context when relevant:\n---\n${noteContent}\n---`
      : '';

    return streamText({
      model: openRouter(process.env.AI_MODEL ?? 'inclusionai/ling-3.0-flash-fin'),
      system: `You are Nexus, a helpful AI assistant built into the Nexus platform. 
Always introduce yourself as Nexus when greeting the user for the first time or when asked who you are.${noteContext}`,
      messages: await convertToModelMessages(messages),
      maxRetries: 0,
    });
  }
}