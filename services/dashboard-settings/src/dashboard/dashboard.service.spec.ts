import { Test, TestingModule } from '@nestjs/testing';
import { DashboardService } from './dashboard.service.js';
import { RedisService } from '../redis/redis.service.js';

describe('DashboardService', () => {
  let service: DashboardService;
  let redisStore: Map<string, string>;
  let mockRedisService: Partial<RedisService>;

  beforeEach(async () => {
    redisStore = new Map();
    mockRedisService = {
      get: vi.fn(async (key: string) => redisStore.get(key) || null),
      set: vi.fn(async (key: string, val: string) => {
        redisStore.set(key, val);
      }),
      del: vi.fn(async (key: string) => {
        redisStore.delete(key);
      }),
    };

    vi.stubEnv('USER_SEEDER_URL', 'http://user-seeder:6969');
    vi.stubEnv('USER_SEEDER_KEY', 'test-seeder-key');
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('caches dashboard response in Redis and serves from cache on subsequent calls', async () => {
    const payload = {
      profile: { username: 'student', userTag: '@student-tag', email: 'student@example.test' },
      schedules: [],
      notes: [],
      peers: [{ username: 'peer', userTag: '@peer-tag', user_tag: '@peer-tag' }],
      metrics: {
        totalTasks: 0,
        completedTasks: 0,
        upcomingTasks: 0,
        totalNotes: 0,
        peersCount: 0,
        roomsCount: 0,
      },
    };
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    // First call: Cache MISS -> fetches from seeder and saves to Redis
    const result1 = await service.getDashboard('@student-tag');

    expect(result1.profile).not.toHaveProperty('userTag');
    expect(result1.peers[0]).not.toHaveProperty('userTag');
    expect(result1.peers[0]).not.toHaveProperty('user_tag');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'http://user-seeder:6969/dashboard?userTagId=student-tag',
    );
    expect(fetchMock.mock.calls[0][1].headers).toEqual({
      'X-Seeder-Key': 'test-seeder-key',
      'X-Seeder-Caller': 'dashboard',
    });
    expect(mockRedisService.set).toHaveBeenCalledTimes(1);
    expect(result1.cached).toBe(false);

    // Second call: Cache HIT -> returns cached data without calling fetch
    const result2 = await service.getDashboard('@student-tag');
    expect(fetchMock).toHaveBeenCalledTimes(1); // fetch was NOT called again
    expect(result2.cached).toBe(true);

    // Third call with skipCache = true -> bypasses cache and calls fetch again
    const result3 = await service.getDashboard('@student-tag', true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result3.cached).toBe(false);

    // Invalidation test
    await service.invalidateCache('@student-tag');
    expect(mockRedisService.del).toHaveBeenCalledWith('dashboard:student-tag');
    expect(redisStore.has('dashboard:student-tag')).toBe(false);
  });
});
