import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { SettingsController } from './settings.controller.js';
import { SettingsService } from './settings.service.js';
import { DashboardController } from '../dashboard/dashboard.controller.js';
import { DashboardService } from '../dashboard/dashboard.service.js';

describe('SettingsController', () => {
  let controller: SettingsController;
  let app: INestApplication;
  let mockSettingsService: {
    getSettings: ReturnType<typeof vi.fn>;
    updateSettings: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockSettingsService = {
      getSettings: vi.fn(async () => ({ profile: {}, settings: {} })),
      updateSettings: vi.fn(async () => ({ success: true })),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SettingsController, DashboardController],
      providers: [
        { provide: SettingsService, useValue: mockSettingsService },
        {
          provide: DashboardService,
          useValue: {
            getDashboard: vi.fn(async () => ({ profile: {}, schedules: [] })),
            invalidateCache: vi.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<SettingsController>(SettingsController);
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('rejects email updates on PUT /api/settings with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .put('/api/settings')
      .set('x-user-tag', 'w3b-tag')
      .send({ email: 'w3b-takeover@audit.test' })
      .expect(400);

    await request(app.getHttpServer())
      .put('/api/settings')
      .set('x-user-tag', 'w3b-tag')
      .send({ email: 'not-an-email' })
      .expect(400);

    expect(mockSettingsService.updateSettings).not.toHaveBeenCalled();
  });

  it('enforces sign-up username rule (3-32 chars, letters/numbers/_/-) on PUT /api/settings', async () => {
    for (const badUsername of ['ab', 'has space', '<script>', 'a'.repeat(33)]) {
      await request(app.getHttpServer())
        .put('/api/settings')
        .set('x-user-tag', 'w3b-tag')
        .send({ username: badUsername })
        .expect(400);
    }
    expect(mockSettingsService.updateSettings).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .put('/api/settings')
      .set('x-user-tag', 'w3b-tag')
      .send({ username: 'valid_user-12' })
      .expect(200);

    expect(mockSettingsService.updateSettings).toHaveBeenCalledTimes(1);
  });

  it('allows dashboard cache-busting _t query param with forbidNonWhitelisted enabled', async () => {
    await request(app.getHttpServer())
      .get('/api/dashboard?fresh=true&_t=1796037556397')
      .set('x-user-tag', 'w3b-tag')
      .expect(200);
  });
});
