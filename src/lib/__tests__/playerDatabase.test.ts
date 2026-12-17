import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchLeaderboard,
  findPlayerByName,
  isCloudDatabaseConfigured,
  LOCAL_PLAYERS_KEY,
  normalizePlayerNameKey,
  registerPlayer,
  renamePlayer,
  syncPlayerProgress,
  validatePlayerName,
} from '@/lib/playerDatabase';
import { createDefaultUserState } from '@/lib/storage';

describe('playerDatabase', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('normalizes and validates player names strictly', () => {
    expect(normalizePlayerNameKey('  Анна   Светлова  ')).toBe('анна светлова');

    expect(validatePlayerName('А').ok).toBe(false);
    expect(validatePlayerName('   ').ok).toBe(false);
    expect(validatePlayerName('А'.repeat(33)).ok).toBe(false);
    expect(validatePlayerName('Анна\nСветлова').ok).toBe(false);
    expect(validatePlayerName('Анна\tСветлова').ok).toBe(false);

    const valid = validatePlayerName('  Анна   Светлова  ');
    expect(valid).toEqual({
      ok: true,
      normalized: 'Анна Светлова',
      nameKey: 'анна светлова',
    });
  });

  it('operates local multi-user registry with zero bots, duplicate detection, sync and unique rename', async () => {
    expect(isCloudDatabaseConfigured()).toBe(false);

    // Initially empty — zero placeholder bots
    const initialBoard = await fetchLeaderboard();
    expect(initialBoard.source).toBe('local');
    expect(initialBoard.players).toEqual([]);

    // Register first real user
    const reg1 = await registerPlayer('  Анна   Светлова ', {
      ...createDefaultUserState(),
      xp: 120,
      lux: 45,
      streak: 2,
      completedModules: ['base:1'],
    });
    expect(reg1.status).toBe('created');
    expect(reg1.source).toBe('local');
    if (reg1.status !== 'created') return;
    expect(reg1.player.name).toBe('Анна Светлова');
    expect(reg1.player.nameKey).toBe('анна светлова');
    expect(reg1.player.xp).toBe(120);

    // Duplicate registration with different case & whitespace returns existing profile
    const dup = await registerPlayer('АННА светлова', createDefaultUserState());
    expect(dup.status).toBe('exists');
    if (dup.status !== 'exists') return;
    expect(dup.existing.id).toBe(reg1.player.id);
    expect(dup.existing.xp).toBe(120);

    // Lookup by name restores snapshot
    const found = await findPlayerByName('анна светлова');
    expect(found?.id).toBe(reg1.player.id);
    expect(found?.stateSnapshot?.completedModules).toEqual(['base:1']);

    // Register second real user
    const reg2 = await registerPlayer('Иван Фотон', {
      ...createDefaultUserState(),
      xp: 350,
      streak: 5,
    });
    expect(reg2.status).toBe('created');
    if (reg2.status !== 'created') return;

    // Sync progress for user 1 above user 2
    const synced = await syncPlayerProgress(reg1.player.id, {
      ...createDefaultUserState(),
      playerId: reg1.player.id,
      isRegistered: true,
      displayName: 'Анна Светлова',
      xp: 480,
      lux: 190,
      streak: 6,
      completedModules: ['base:1', 'base:2'],
      completedScenarioIds: ['sc-01-photometry'],
    });
    expect(synced?.xp).toBe(480);
    expect(synced?.completedModulesCount).toBe(2);
    expect(synced?.completedScenariosCount).toBe(1);

    // Leaderboard sorted by XP DESC with only real users
    const board = await fetchLeaderboard();
    expect(board.players).toHaveLength(2);
    expect(board.players[0].name).toBe('Анна Светлова');
    expect(board.players[0].xp).toBe(480);
    expect(board.players[1].name).toBe('Иван Фотон');

    // Rename rejects taken name (case-insensitive)
    const takenRename = await renamePlayer(reg2.player.id, '  анна светлова ');
    expect(takenRename.ok).toBe(false);

    // Rename succeeds for free name
    const okRename = await renamePlayer(reg2.player.id, 'Иван Лучев');
    expect(okRename.ok).toBe(true);
    if (okRename.ok) {
      expect(okRename.player.name).toBe('Иван Лучев');
      expect(okRename.player.nameKey).toBe('иван лучев');
    }

    const storedRaw = window.localStorage.getItem(LOCAL_PLAYERS_KEY);
    expect(storedRaw).toContain('Иван Лучев');
  });

  it('uses Supabase PostgREST with sb_publishable key (no Authorization header), encodeURIComponent, lightweight leaderboard projection, and 409 conflict handling', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://demo-project.supabase.co/');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'sb_publishable_test_key_123');
    expect(isCloudDatabaseConfigured()).toBe(true);

    const calls: Array<{ url: string; method: string; headers: Record<string, string> }> = [];

    const existingRow = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Анна Светлова',
      name_key: 'анна светлова',
      xp: 420,
      lux: 150,
      streak: 4,
      completed_modules_count: 3,
      completed_scenarios_count: 1,
      updated_at: '2026-04-12T10:00:00.000Z',
      state_snapshot: {
        ...createDefaultUserState(),
        xp: 420,
        displayName: 'Анна Светлова',
        isRegistered: true,
      },
    };

    let selectByNameCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method ?? 'GET').toUpperCase();
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calls.push({ url, method, headers });

      // Leaderboard lightweight GET
      if (method === 'GET' && url.includes('order=xp.desc')) {
        return new Response(
          JSON.stringify([
            {
              id: existingRow.id,
              name: existingRow.name,
              name_key: existingRow.name_key,
              xp: existingRow.xp,
              lux: existingRow.lux,
              streak: existingRow.streak,
              completed_modules_count: existingRow.completed_modules_count,
              completed_scenarios_count: existingRow.completed_scenarios_count,
              updated_at: existingRow.updated_at,
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      // Race condition test: first GET by name_key returns [], POST returns 409, second GET returns existingRow
      if (method === 'GET' && url.includes('name_key=eq.')) {
        selectByNameCalls += 1;
        return new Response(
          JSON.stringify(selectByNameCalls === 1 ? [] : [existingRow]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (method === 'POST') {
        return new Response(
          JSON.stringify({ code: '23505', message: 'duplicate key value' }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (method === 'PATCH') {
        return new Response(
          JSON.stringify({ code: '23505', message: 'duplicate key value' }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return new Response('[]', { status: 200 });
    });

    vi.stubGlobal('fetch', fetchMock);

    // 1) fetchLeaderboard: lightweight projection (NO state_snapshot), sb_publishable key -> apikey ONLY (no Authorization)
    const board = await fetchLeaderboard();
    expect(board.source).toBe('supabase');
    expect(board.players).toHaveLength(1);
    expect(board.players[0].name).toBe('Анна Светлова');
    expect(board.players[0].stateSnapshot).toBeUndefined();

    const lbCall = calls[0];
    expect(lbCall.url).toContain(
      'select=id,name,name_key,xp,lux,streak,completed_modules_count,completed_scenarios_count,updated_at',
    );
    expect(lbCall.url).not.toContain('state_snapshot');
    expect(lbCall.url).toContain('order=xp.desc,streak.desc,updated_at.asc&limit=100');
    expect(lbCall.headers.apikey).toBe('sb_publishable_test_key_123');
    expect(lbCall.headers.Authorization).toBeUndefined();

    // 2) registerPlayer race condition: POST 409 -> re-fetches existing record using encodeURIComponent
    const raceResult = await registerPlayer('Анна Светлова', createDefaultUserState());
    expect(raceResult.status).toBe('exists');
    expect(raceResult.source).toBe('supabase');
    if (raceResult.status === 'exists') {
      expect(raceResult.existing.id).toBe(existingRow.id);
      expect(raceResult.existing.stateSnapshot?.xp).toBe(420);
    }

    const encodedKey = encodeURIComponent('анна светлова');
    const nameQueryCall = calls.find((c) => c.url.includes(`name_key=eq.${encodedKey}`));
    expect(nameQueryCall).toBeDefined();
    expect(nameQueryCall?.url).toContain('state_snapshot');

    // 3) renamePlayer with legacy JWT key sends both apikey and Authorization: Bearer
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.signature');
    selectByNameCalls = 0; // first GET returns [] so PATCH runs and hits 409
    const renameConflict = await renamePlayer(
      '22222222-2222-4222-8222-222222222222',
      'Анна Светлова',
    );
    expect(renameConflict).toEqual({
      ok: false,
      error: 'Это имя уже занято другим участником.',
    });
    const patchCall = calls.find((c) => c.method === 'PATCH');
    expect(patchCall?.headers.apikey).toBe(
      'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.signature',
    );
    expect(patchCall?.headers.Authorization).toBe(
      'Bearer eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.signature',
    );
  });
});
