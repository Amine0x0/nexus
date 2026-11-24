import {
  BadGatewayException,
  BadRequestException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { convertToModelMessages, generateText, streamText } from 'ai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AiCopilotService } from './aicopilot.service.js';

vi.mock('ai', () => ({
  convertToModelMessages: vi.fn(async (messages) => messages),
  generateText: vi.fn(),
  Output: { object: vi.fn((options) => options) },
  streamText: vi.fn(),
  jsonSchema: vi.fn((schema) => schema),
}));

vi.mock('@ai-sdk/openai', () => ({
  createOpenAI: vi.fn(() => vi.fn(() => ({}))),
}));

describe('AiCopilotService', () => {
  const service = new AiCopilotService();
  const loggerError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

  beforeEach(() => {
    vi.stubEnv('OPENROUTER_API_KEY', 'test-key');
    vi.stubEnv('OPENAI_API_KEY', '');
    vi.mocked(generateText).mockReset();
    vi.mocked(convertToModelMessages).mockReset();
    vi.mocked(convertToModelMessages).mockImplementation(async (messages) => messages);
    vi.mocked(streamText).mockReset();
    loggerError.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const request = {
    goal: 'Learn linear algebra',
    notes: [],
  };

  it('returns a service-unavailable error when OpenRouter credentials are expired', async () => {
    vi.mocked(generateText).mockRejectedValue(
      Object.assign(new Error('Unauthorized'), { statusCode: 401 }),
    );

    await expect(service.generateRoadmap(request)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(loggerError).not.toHaveBeenCalled();
  });

  it('returns a bad-gateway error for other provider failures', async () => {
    vi.mocked(generateText).mockRejectedValue(
      Object.assign(new Error('Provider failed'), { statusCode: 502 }),
    );

    await expect(service.generateRoadmap(request)).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('rejects AI requests with missing provider credentials before calling OpenRouter', async () => {
    vi.stubEnv('OPENROUTER_API_KEY', '');

    await expect(service.generateRoadmap(request)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(generateText).not.toHaveBeenCalled();
  });

  it('maps chat-provider authentication errors to a safe stream message', () => {
    const message = service.reportStreamError(
      Object.assign(new Error('Unauthorized'), { statusCode: 401 }),
    );

    expect(message).toContain('invalid or expired');
    expect(message).not.toContain('Unauthorized');
    expect(loggerError).not.toHaveBeenCalled();
  });

  it('rejects malformed chat messages as a client error', async () => {
    vi.mocked(convertToModelMessages).mockRejectedValue(new Error('invalid message'));

    await expect(service.streamResponse([], undefined, [])).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(streamText).not.toHaveBeenCalled();
  });

  it('maps synchronous chat-provider failures to a bad-gateway error', async () => {
    vi.mocked(streamText).mockImplementation(() => {
      throw Object.assign(new Error('Provider failed'), { statusCode: 502 });
    });

    await expect(service.streamResponse([], undefined, [])).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });
});
