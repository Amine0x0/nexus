import { Test, TestingModule } from '@nestjs/testing';
import { NotesController } from './notes.controller.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('NotesController', () => {
  let controller: NotesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotesController],
      providers: [{ provide: PrismaService, useValue: {} }],
    }).compile();

    controller = module.get<NotesController>(NotesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
