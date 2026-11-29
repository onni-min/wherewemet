import type { LocalDate } from '@/core/dates';
import { DEFAULT_AUTO_END_HOURS, DEFAULT_REMINDER_TIME } from '@/core/events';

import type { RepoContext } from './context';

/** Settings keys and types (SPEC §5.3). Values are stored as JSON. */
export type Settings = {
  onboarded: boolean;
  own_linkedin_url: string | null;
  auto_end_hours: number;
  auto_open_linkedin: boolean;
  morning_reminder: { enabled: boolean; time: string };
  first_launch_date: LocalDate | null;
  dma_token_expires_at: number | null;
  last_sync_at: number | null;
  last_sync_result: unknown;
};

export const SETTINGS_DEFAULTS: Readonly<Settings> = Object.freeze({
  onboarded: false,
  own_linkedin_url: null,
  auto_end_hours: DEFAULT_AUTO_END_HOURS,
  auto_open_linkedin: true,
  morning_reminder: { enabled: true, time: DEFAULT_REMINDER_TIME },
  first_launch_date: null,
  dma_token_expires_at: null,
  last_sync_at: null,
  last_sync_result: null,
});

export function createSettingsRepo({ db, now, emit }: RepoContext) {
  async function get<K extends keyof Settings>(key: K): Promise<Settings[K]> {
    const row = await db.get<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
    if (!row) return SETTINGS_DEFAULTS[key];
    try {
      return JSON.parse(row.value) as Settings[K];
    } catch {
      return SETTINGS_DEFAULTS[key]; // corrupt value: fall back rather than crash
    }
  }

  async function set<K extends keyof Settings>(key: K, value: Settings[K]): Promise<void> {
    await db.run(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, JSON.stringify(value)],
    );
    emit('settings');
  }

  return {
    get,
    set,
    async getAll(): Promise<Settings> {
      const out = { ...SETTINGS_DEFAULTS } as Settings;
      for (const key of Object.keys(SETTINGS_DEFAULTS) as (keyof Settings)[]) {
        (out as Record<string, unknown>)[key] = await get(key);
      }
      return out;
    },
    /** Stores first_launch_date once (SPEC §3.7-c) and returns the stored value. */
    async ensureFirstLaunchDate(today: LocalDate): Promise<LocalDate> {
      const existing = await get('first_launch_date');
      if (existing) return existing;
      await set('first_launch_date', today);
      return today;
    },
    async dismissSuggestion(key: string): Promise<void> {
      await db.run(
        'INSERT OR IGNORE INTO dismissed_suggestions (key, dismissed_at) VALUES (?, ?)',
        [key, now()],
      );
      emit('dismissed_suggestions');
    },
    async listDismissed(): Promise<string[]> {
      const rows = await db.all<{ key: string }>(
        'SELECT key FROM dismissed_suggestions ORDER BY key',
      );
      return rows.map((r) => r.key);
    },
  };
}

export type SettingsRepo = ReturnType<typeof createSettingsRepo>;
