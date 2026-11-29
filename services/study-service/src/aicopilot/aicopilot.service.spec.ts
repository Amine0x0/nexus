import {
  BadGatewayException,
  BadRequestException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { convertToModelMessages, generateText, streamText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AiCopilotService } from './aicopilot.service.js';

vi.mock('ai', () => ({
  convertToModelMessages: vi.fn(async (messages) => messages),
  generateText: vi.fn(),
  Output: { object: vi.fn((options) => options) },
  streamText: vi.fn(),
  jsonSchema: vi.fn((schema) => schema),
}));

vi.mock('@ai-sdk/google', () => ({
  createGoogleGenerativeAI: vi.fn(() => vi.fn(() => ({}))),
}));

describe('AiCopilotService', () => {
  const service = new AiCopilotService();
  const loggerError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

  beforeEach(() => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    vi.mocked(generateText).mockReset();
    vi.mocked(convertToModelMessages).mockReset();
    vi.mocked(convertToModelMessages).mockImplementation(async (messages) => messages);
    vi.mocked(streamText).mockReset();
    vi.mocked(createGoogleGenerativeAI).mockClear();
    loggerError.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const request = {
    goal: 'Learn linear algebra',
    notes: [],
  };

  it('returns a service-unavailable error when Gemini credentials are invalid', async () => {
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

  it('allows enough output tokens for a detailed roadmap', async () => {
    vi.mocked(generateText).mockRejectedValue(
      Object.assign(new Error('Provider failed'), { statusCode: 502 }),
    );

    await expect(service.generateRoadmap(request)).rejects.toBeInstanceOf(BadGatewayException);
    expect(generateText).toHaveBeenCalledWith(
      expect.objectContaining({ maxOutputTokens: 4096 }),
    );
  });

  it('rejects AI requests with missing provider credentials before calling Gemini', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');

    await expect(service.generateRoadmap(request)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(generateText).not.toHaveBeenCalled();
  });

  it('uses the Gemini API key and Flash model', async () => {
    await service.streamResponse([], undefined, []);

    expect(createGoogleGenerativeAI).toHaveBeenCalledWith({ apiKey: 'test-key' });
    expect(createGoogleGenerativeAI.mock.results[0].value).toHaveBeenCalledWith(
      'gemini-3.5-flash-lite',
    );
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

  it('explains when Gemini content generation is blocked by project API settings', async () => {
    vi.mocked(generateText).mockRejectedValue(
      Object.assign(new Error('Forbidden'), { statusCode: 403 }),
    );

    await expect(service.generateRoadmap(request)).rejects.toThrow(
      'Generative Language API is disabled or restricted',
    );
  });
});
