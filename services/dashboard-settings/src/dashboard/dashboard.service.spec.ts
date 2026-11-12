import { Test, TestingModule } from '@nestjs/testing';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;

  beforeEach(async () => {
    vi.stubEnv('USER_SEEDER_URL', 'http://user-seeder:6969');
    vi.stubEnv('USER_SEEDER_KEY', 'test-seeder-key');
    const module: TestingModule = await Test.createTestingModule({
      providers: [DashboardService],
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

  it('loads the dashboard through one internal seeder request without caching it', async () => {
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
      () => new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await service.getDashboard('@student-tag');

    expect(result.profile).not.toHaveProperty('userTag');
    expect(result.peers[0]).not.toHaveProperty('userTag');
    expect(result.peers[0]).not.toHaveProperty('user_tag');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'http://user-seeder:6969/dashboard?userTagId=student-tag',
    );
    expect(fetchMock.mock.calls[0][1].headers).toEqual({
      'X-Seeder-Key': 'test-seeder-key',
      'X-Seeder-Caller': 'dashboard',
    });
    const { userTag: _userTag, ...profile } = payload.profile;
    const { userTag: _peerUserTag, user_tag: _peerUserTagSnake, ...peer } = payload.peers[0];
    const safePayload = { ...payload, profile, peers: [peer] };
    expect(result).toEqual({ ...safePayload, cached: false });

    await service.getDashboard('@student-tag');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
