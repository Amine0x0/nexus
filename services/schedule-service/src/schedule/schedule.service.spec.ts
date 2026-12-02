import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ScheduleService } from './schedule.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('ScheduleService', () => {
  let service: ScheduleService;
  let mockPrisma: {
    user: { findUnique: ReturnType<typeof vi.fn> };
    schedule: {
      create: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(async () => {
    mockPrisma = {
      user: { findUnique: vi.fn() },
      schedule: {
        create: vi.fn(async ({ data }) => ({
          id: 'sched-1',
          ...data,
        })),
        findFirst: vi.fn(),
        findMany: vi.fn(async () => []),
        update: vi.fn(async ({ where, data }) => ({
          id: where.id,
          name: 'Updated',
          description: '',
          date: new Date('2026-12-01T00:00:00.000Z'),
          startTime: '10:00',
          duration: 60,
          userId: 'u1',
          ...data,
        })),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScheduleService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ScheduleService>(ScheduleService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('allows creating multiple events at the same date and start time', async () => {
    const dto = {
      title: 'Event 1',
      description: 'First event',
      date: '2026-12-05',
      startTime: '10:00',
      duration: 60,
    };
    const first = await service.create('u1', dto);
    const second = await service.create('u1', { ...dto, title: 'Event 2' });

    expect(first.title).toBe('Event 1');
    expect(second.title).toBe('Event 2');
    expect(mockPrisma.schedule.create).toHaveBeenCalledTimes(2);
  });

  it('enforces max 100 chars for title and max 2000 chars for description', async () => {
    await expect(
      service.create('u1', {
        title: 'a'.repeat(101),
        date: '2026-12-05',
        startTime: '10:00',
        duration: 60,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create('u1', {
        title: 'Valid title',
        description: 'b'.repeat(2001),
        date: '2026-12-05',
        startTime: '10:00',
        duration: 60,
      }),
    ).rejects.toThrow(BadRequestException);

    mockPrisma.user.findUnique.mockResolvedValue({ id: 'u1', userTagId: 'hassan' });
    const report = await service.importSchedules('hassan', {
      format: 'json',
      dryRun: true,
      data: [
        {
          name: 'a'.repeat(101),
          date: '2026-12-05',
          startTime: '10:00',
          duration: 60,
          description: 'b'.repeat(2001),
        },
      ],
    });
    expect(report.errors).toEqual([
      expect.objectContaining({ row: 1, field: 'name' }),
      expect.objectContaining({ row: 1, field: 'description' }),
    ]);
  });

  it('flags non-object rows (null, primitives, arrays) in importSchedules without throwing 500', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'u1', userTagId: 'hassan' });

    const report = await service.importSchedules('hassan', {
      format: 'json',
      dryRun: true,
      data: [
        null,
        'not-an-object',
        [],
        {
          name: 'Valid row',
          date: '2026-12-05',
          startTime: '10:00',
          duration: 60,
          description: '',
        },
      ],
    });

    expect(report.total).toBe(4);
    expect(report.valid).toBe(1);
    expect(report.errors).toEqual([
      { row: 1, field: 'row', message: 'row must be an object' },
      { row: 2, field: 'row', message: 'row must be an object' },
      { row: 3, field: 'row', message: 'row must be an object' },
    ]);
    expect(report.preview).toHaveLength(1);
  });
});
