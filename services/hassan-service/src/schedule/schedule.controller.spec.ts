import { Test, TestingModule } from '@nestjs/testing';
import { ScheduleController } from './schedule.controller.js';
import { ScheduleService } from './schedule.service.js';

describe('ScheduleController', () => {
  let controller: ScheduleController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ScheduleController],
      providers: [
        {
          provide: ScheduleService,
          useValue: {
            requireUser: () => Promise.resolve({ id: 'u1' }),
            findAll: () => Promise.resolve([]),
            create: () => Promise.resolve({}),
            findOne: () => Promise.resolve({}),
            update: () => Promise.resolve({}),
            remove: () => Promise.resolve({}),
          },
        },
      ],
    }).compile();

    controller = module.get<ScheduleController>(ScheduleController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
