import { Test, TestingModule } from '@nestjs/testing';
import { AiCopilotController } from './aicopilot.controller.js';
import { AiCopilotService } from './aicopilot.service.js';

describe('AiCopilotController', () => {
  let controller: AiCopilotController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AiCopilotController],
      providers: [{ provide: AiCopilotService, useValue: {} }],
    }).compile();

    controller = module.get<AiCopilotController>(AiCopilotController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
