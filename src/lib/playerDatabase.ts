import type { PlayerRecord, UserState } from '@/types/luxlab';

export const LOCAL_PLAYERS_KEY = 'luxlab_players_v1';

const LEADERBOARD_SELECT_COLUMNS =
  'id,name,name_key,xp,lux,streak,completed_modules_count,completed_scenarios_count,updated_at';
const FULL_PLAYER_SELECT_COLUMNS = `${LEADERBOARD_SELECT_COLUMNS},state_snapshot`;

const DUPLICATE_NAME_ERROR = 'Это имя уже занято другим участником.';
// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;

interface SupabaseConfig {
  url: string;
  apiKey: string;
}

interface SupabasePlayerRow {
  id: string;
  name: string;
  name_key: string;
  xp: number;
  lux: number;
  streak: number;
  completed_modules_count: number;
  completed_scenarios_count: number;
  updated_at: string;
  state_snapshot?: UserState | null;
}

export type NameValidationResult =
  | { ok: true; normalized: string; nameKey: string }
  | { ok: false; error: string };

export type RegisterPlayerResult =
  | { status: 'created'; player: PlayerRecord; source: 'supabase' | 'local' }
  | { status: 'exists'; existing: PlayerRecord; source: 'supabase' | 'local' };

export type RenamePlayerResult =
  | { ok: true; player: PlayerRecord }
  | { ok: false; error: string };

export interface LeaderboardFetchResult {
  players: PlayerRecord[];
  source: 'supabase' | 'local';
  error?: string;
}

export function normalizePlayerNameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function validatePlayerName(name: string): NameValidationResult {
  if (CONTROL_CHAR_RE.test(name)) {
    return {
      ok: false,
      error: 'Имя не должно содержать управляющие символы или переносы строк.',
    };
  }
  const normalized = name.trim().replace(/\s+/g, ' ');
  if (normalized.length < 2) {
    return { ok: false, error: 'Имя должно содержать минимум 2 символа.' };
  }
  if (normalized.length > 32) {
    return { ok: false, error: 'Имя не должно превышать 32 символа.' };
  }
  return {
    ok: true,
    normalized,
    nameKey: normalized.toLowerCase(),
  };
}

function getSupabaseConfig(): SupabaseConfig | null {
  const env = import.meta.env as Record<string, string | undefined>;
  const rawUrl = (env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const rawKey = (
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!rawUrl || !rawKey) {
    return null;
  }
  return { url: rawUrl, apiKey: rawKey };
}

export function isCloudDatabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function generatePlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  // RFC 4122 version 4 UUID bits
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function buildSupabaseHeaders(
  apiKey: string,
  extra: Record<string, string> = {},
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: apiKey,
    Accept: 'application/json',
    ...extra,
  };
  // Send Authorization header only for legacy JWT anon keys (3 dot-separated segments).
  // New sb_publishable_... keys use apikey only.
  if (apiKey.split('.').length === 3) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

function toNonNegativeInt(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : 0;
}

function rowToPlayerRecord(row: SupabasePlayerRow): PlayerRecord {
  const record: PlayerRecord = {
    id: row.id,
    name: row.name,
    nameKey: row.name_key,
    xp: toNonNegativeInt(row.xp),
    lux: toNonNegativeInt(row.lux),
    streak: toNonNegativeInt(row.streak),
    completedModulesCount: toNonNegativeInt(row.completed_modules_count),
    completedScenariosCount: toNonNegativeInt(row.completed_scenarios_count),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
  };
  if (row.state_snapshot && typeof row.state_snapshot === 'object') {
    record.stateSnapshot = row.state_snapshot;
  }
  return record;
}

function buildRecordFromState(
  playerId: string,
  name: string,
  nameKey: string,
  state: UserState,
): PlayerRecord {
  const now = new Date().toISOString();
  const snapshot: UserState = {
    ...state,
    playerId,
    displayName: name,
    isRegistered: true,
  };
  return {
    id: playerId,
    name,
    nameKey,
    xp: toNonNegativeInt(state.xp),
    lux: toNonNegativeInt(state.lux),
    streak: toNonNegativeInt(state.streak),
    completedModulesCount: Array.isArray(state.completedModules)
      ? state.completedModules.length
      : 0,
    completedScenariosCount: Array.isArray(state.completedScenarioIds)
      ? state.completedScenarioIds.length
      : 0,
    updatedAt: now,
    stateSnapshot: snapshot,
  };
}

function recordToSupabasePayload(record: PlayerRecord): Record<string, unknown> {
  return {
    id: record.id,
    name: record.name,
    name_key: record.nameKey,
    xp: record.xp,
    lux: record.lux,
    streak: record.streak,
    completed_modules_count: record.completedModulesCount,
    completed_scenarios_count: record.completedScenariosCount,
    state_snapshot: record.stateSnapshot ?? null,
    updated_at: record.updatedAt,
  };
}

function sortPlayerRecords(players: PlayerRecord[]): PlayerRecord[] {
  return [...players].sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.streak !== a.streak) return b.streak - a.streak;
    if (a.updatedAt !== b.updatedAt) return a.updatedAt.localeCompare(b.updatedAt);
    return a.name.localeCompare(b.name, 'ru');
  });
}

function isValidLocalRecord(item: unknown): item is PlayerRecord {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const obj = item as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    obj.id.length > 0 &&
    typeof obj.name === 'string' &&
    obj.name.length > 0 &&
    typeof obj.nameKey === 'string' &&
    obj.nameKey.length > 0
  );
}

function readLocalPlayers(): PlayerRecord[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_PLAYERS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidLocalRecord).map((p) => ({
      ...p,
      xp: toNonNegativeInt(p.xp),
      lux: toNonNegativeInt(p.lux),
      streak: toNonNegativeInt(p.streak),
      completedModulesCount: toNonNegativeInt(p.completedModulesCount),
      completedScenariosCount: toNonNegativeInt(p.completedScenariosCount),
      updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

function writeLocalPlayers(players: PlayerRecord[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LOCAL_PLAYERS_KEY, JSON.stringify(players));
  } catch {
    // Ignore storage quota errors in restricted modes
  }
}

function upsertLocalPlayer(record: PlayerRecord): PlayerRecord {
  const players = readLocalPlayers();
  const idx = players.findIndex((p) => p.id === record.id);
  if (idx >= 0) {
    players[idx] = record;
  } else {
    players.push(record);
  }
  writeLocalPlayers(players);
  return record;
}

async function fetchSupabasePlayerByNameKey(
  config: SupabaseConfig,
  nameKey: string,
): Promise<PlayerRecord | null> {
  const endpoint = `${config.url}/rest/v1/luxlab_players?select=${FULL_PLAYER_SELECT_COLUMNS}&name_key=eq.${encodeURIComponent(nameKey)}&limit=1`;
  const res = await fetch(endpoint, {
    method: 'GET',
    headers: buildSupabaseHeaders(config.apiKey),
  });
  if (!res.ok) {
    throw new Error(`Supabase select failed with status ${res.status}`);
  }
  const rows = (await res.json()) as SupabasePlayerRow[];
  if (!Array.isArray(rows) || rows.length === 0) {
    return null;
  }
  return rowToPlayerRecord(rows[0]);
}

export async function findPlayerByName(name: string): Promise<PlayerRecord | null> {
  const nameKey = normalizePlayerNameKey(name);
  if (!nameKey) return null;

  const config = getSupabaseConfig();
  if (config) {
    try {
      return await fetchSupabasePlayerByNameKey(config, nameKey);
    } catch {
      // Fall back to local registry when offline or cloud unavailable
    }
  }

  return readLocalPlayers().find((p) => p.nameKey === nameKey) ?? null;
}

export async function registerPlayer(
  name: string,
  initialState: UserState,
): Promise<RegisterPlayerResult> {
  const validation = validatePlayerName(name);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const candidate = buildRecordFromState(
    generatePlayerId(),
    validation.normalized,
    validation.nameKey,
    initialState,
  );

  const config = getSupabaseConfig();
  if (config) {
    try {
      const existing = await fetchSupabasePlayerByNameKey(config, validation.nameKey);
      if (existing) {
        return { status: 'exists', existing, source: 'supabase' };
      }

      const res = await fetch(`${config.url}/rest/v1/luxlab_players`, {
        method: 'POST',
        headers: buildSupabaseHeaders(config.apiKey, {
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        }),
        body: JSON.stringify(recordToSupabasePayload(candidate)),
      });

      if (res.status === 409) {
        const conflicted = await fetchSupabasePlayerByNameKey(config, validation.nameKey);
        if (conflicted) {
          return { status: 'exists', existing: conflicted, source: 'supabase' };
        }
        throw new Error(DUPLICATE_NAME_ERROR);
      }

      if (!res.ok) {
        throw new Error(`Supabase insert failed with status ${res.status}`);
      }

      const rows = (await res.json()) as SupabasePlayerRow[];
      const created =
        Array.isArray(rows) && rows.length > 0 ? rowToPlayerRecord(rows[0]) : candidate;
      upsertLocalPlayer(created);
      return { status: 'created', player: created, source: 'supabase' };
    } catch {
      // Fall back to local multi-user registry when network or cloud fails
    }
  }

  const localPlayers = readLocalPlayers();
  const localExisting = localPlayers.find((p) => p.nameKey === validation.nameKey);
  if (localExisting) {
    return { status: 'exists', existing: localExisting, source: 'local' };
  }

  upsertLocalPlayer(candidate);
  return { status: 'created', player: candidate, source: 'local' };
}

export async function syncPlayerProgress(
  playerId: string,
  state: UserState,
): Promise<PlayerRecord | null> {
  if (!playerId) return null;
  const validation = validatePlayerName(state.displayName);
  const normalizedName = validation.ok
    ? validation.normalized
    : state.displayName.trim().slice(0, 32) || 'Инженер-светотехник';
  const nameKey = validation.ok
    ? validation.nameKey
    : normalizePlayerNameKey(normalizedName);

  const record = buildRecordFromState(playerId, normalizedName, nameKey, state);
  upsertLocalPlayer(record);

  const config = getSupabaseConfig();
  if (!config) {
    return record;
  }

  try {
    const patchPayload = {
      name: record.name,
      name_key: record.nameKey,
      xp: record.xp,
      lux: record.lux,
      streak: record.streak,
      completed_modules_count: record.completedModulesCount,
      completed_scenarios_count: record.completedScenariosCount,
      state_snapshot: record.stateSnapshot ?? null,
      updated_at: record.updatedAt,
    };

    const res = await fetch(
      `${config.url}/rest/v1/luxlab_players?id=eq.${encodeURIComponent(playerId)}`,
      {
        method: 'PATCH',
        headers: buildSupabaseHeaders(config.apiKey, {
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        }),
        body: JSON.stringify(patchPayload),
      },
    );

    if (!res.ok) {
      return record;
    }

    const rows = (await res.json()) as SupabasePlayerRow[];
    if (Array.isArray(rows) && rows.length > 0) {
      const updated = rowToPlayerRecord(rows[0]);
      upsertLocalPlayer(updated);
      return updated;
    }

    // Legacy user migrated locally before cloud row existed: attempt insert once
    const insertRes = await fetch(`${config.url}/rest/v1/luxlab_players`, {
      method: 'POST',
      headers: buildSupabaseHeaders(config.apiKey, {
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      }),
      body: JSON.stringify(recordToSupabasePayload(record)),
    });
    if (insertRes.ok) {
      const insertedRows = (await insertRes.json()) as SupabasePlayerRow[];
      if (Array.isArray(insertedRows) && insertedRows.length > 0) {
        const created = rowToPlayerRecord(insertedRows[0]);
        upsertLocalPlayer(created);
        return created;
      }
    }
    return record;
  } catch {
    return record;
  }
}

export async function renamePlayer(
  playerId: string,
  newName: string,
): Promise<RenamePlayerResult> {
  const validation = validatePlayerName(newName);
  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  const now = new Date().toISOString();
  const config = getSupabaseConfig();

  if (config) {
    try {
      const existing = await fetchSupabasePlayerByNameKey(config, validation.nameKey);
      if (existing && existing.id !== playerId) {
        return { ok: false, error: DUPLICATE_NAME_ERROR };
      }

      const res = await fetch(
        `${config.url}/rest/v1/luxlab_players?id=eq.${encodeURIComponent(playerId)}`,
        {
          method: 'PATCH',
          headers: buildSupabaseHeaders(config.apiKey, {
            'Content-Type': 'application/json',
            Prefer: 'return=representation',
          }),
          body: JSON.stringify({
            name: validation.normalized,
            name_key: validation.nameKey,
            updated_at: now,
          }),
        },
      );

      if (res.status === 409) {
        return { ok: false, error: DUPLICATE_NAME_ERROR };
      }

      if (!res.ok) {
        throw new Error(`Supabase rename failed with status ${res.status}`);
      }

      const rows = (await res.json()) as SupabasePlayerRow[];
      const hasRemoteRow = Array.isArray(rows) && rows.length > 0;
      const remoteUpdated = hasRemoteRow ? rowToPlayerRecord(rows[0]) : null;

      const localList = readLocalPlayers();
      const idx = localList.findIndex((p) => p.id === playerId);
      let resolvedPlayer: PlayerRecord;

      if (idx >= 0) {
        const existingLocal = localList[idx];
        resolvedPlayer = remoteUpdated
          ? {
              ...existingLocal,
              ...remoteUpdated,
              stateSnapshot: existingLocal.stateSnapshot
                ? { ...existingLocal.stateSnapshot, displayName: remoteUpdated.name }
                : remoteUpdated.stateSnapshot,
            }
          : {
              ...existingLocal,
              name: validation.normalized,
              nameKey: validation.nameKey,
              updatedAt: now,
              stateSnapshot: existingLocal.stateSnapshot
                ? { ...existingLocal.stateSnapshot, displayName: validation.normalized }
                : existingLocal.stateSnapshot,
            };
        localList[idx] = resolvedPlayer;
        writeLocalPlayers(localList);
      } else {
        resolvedPlayer = remoteUpdated ?? {
          id: playerId,
          name: validation.normalized,
          nameKey: validation.nameKey,
          xp: 0,
          lux: 0,
          streak: 0,
          completedModulesCount: 0,
          completedScenariosCount: 0,
          updatedAt: now,
        };
      }

      return { ok: true, player: resolvedPlayer };
    } catch {
      // Fall back to local registry when offline
    }
  }

  const localPlayers = readLocalPlayers();
  const conflict = localPlayers.find(
    (p) => p.nameKey === validation.nameKey && p.id !== playerId,
  );
  if (conflict) {
    return { ok: false, error: DUPLICATE_NAME_ERROR };
  }

  const idx = localPlayers.findIndex((p) => p.id === playerId);
  if (idx >= 0) {
    const current = localPlayers[idx];
    const updated: PlayerRecord = {
      ...current,
      name: validation.normalized,
      nameKey: validation.nameKey,
      updatedAt: now,
      stateSnapshot: current.stateSnapshot
        ? { ...current.stateSnapshot, displayName: validation.normalized }
        : undefined,
    };
    localPlayers[idx] = updated;
    writeLocalPlayers(localPlayers);
    return { ok: true, player: updated };
  }

  const fallbackRecord: PlayerRecord = {
    id: playerId,
    name: validation.normalized,
    nameKey: validation.nameKey,
    xp: 0,
    lux: 0,
    streak: 0,
    completedModulesCount: 0,
    completedScenariosCount: 0,
    updatedAt: now,
  };
  localPlayers.push(fallbackRecord);
  writeLocalPlayers(localPlayers);
  return { ok: true, player: fallbackRecord };
}

export function getLocalLeaderboardPlayers(): PlayerRecord[] {
  return sortPlayerRecords(readLocalPlayers());
}

export async function fetchLeaderboard(): Promise<LeaderboardFetchResult> {
  const config = getSupabaseConfig();
  if (config) {
    try {
      const endpoint = `${config.url}/rest/v1/luxlab_players?select=${LEADERBOARD_SELECT_COLUMNS}&order=xp.desc,streak.desc,updated_at.asc&limit=100`;
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: buildSupabaseHeaders(config.apiKey),
      });
      if (!res.ok) {
        throw new Error(`Supabase leaderboard failed with status ${res.status}`);
      }
      const rows = (await res.json()) as SupabasePlayerRow[];
      const players = Array.isArray(rows) ? rows.map(rowToPlayerRecord) : [];
      return { players: sortPlayerRecords(players), source: 'supabase' };
    } catch {
      return {
        players: sortPlayerRecords(readLocalPlayers()),
        source: 'local',
        error: 'Облачная база временно недоступна — показан локальный реестр.',
      };
    }
  }

  return {
    players: sortPlayerRecords(readLocalPlayers()),
    source: 'local',
  };
}
