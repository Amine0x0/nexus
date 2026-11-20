import { Test, TestingModule } from '@nestjs/testing';
import { AiConversationsService } from './ai-conversations.service.js';
import { AiUsageService } from './ai-usage.service.js';
import { AiCopilotController } from './aicopilot.controller.js';
import { AiCopilotService } from './aicopilot.service.js';

describe('AiCopilotController', () => {
  let controller: AiCopilotController;
  const aiCopilotService = {
    streamResponse: vi.fn(),
    reportStreamError: vi.fn(),
  };
  const aiConversationsService = {
    findConversations: vi.fn(),
    createConversation: vi.fn(),
    findConversation: vi.fn(),
    appendMessages: vi.fn(),
  };
  const aiUsageService = {
    getDailyUsage: vi.fn(),
    consumeChatMessage: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AiCopilotController],
      providers: [
        { provide: AiCopilotService, useValue: aiCopilotService },
        { provide: AiConversationsService, useValue: aiConversationsService },
        { provide: AiUsageService, useValue: aiUsageService },
      ],
    }).compile();

    controller = module.get<AiCopilotController>(AiCopilotController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

});
