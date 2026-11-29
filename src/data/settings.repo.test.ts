import { SETTINGS_DEFAULTS } from './settings.repo';
import { setup } from './__tests__/helpers';

describe('settings repo', () => {
  it('returns defaults, stores typed JSON, survives corrupt values', async () => {
    const { repos, db } = await setup();
    expect(await repos.settings.get('auto_end_hours')).toBe(12);
    expect(await repos.settings.get('morning_reminder')).toEqual({ enabled: true, time: '10:00' });
    await repos.settings.set('morning_reminder', { enabled: false, time: '09:30' });
    await repos.settings.set('own_linkedin_url', 'https://www.linkedin.com/in/onni/');
    expect(await repos.settings.get('morning_reminder')).toEqual({ enabled: false, time: '09:30' });
    await db.run(`INSERT INTO settings (key, value) VALUES ('auto_open_linkedin', '{broken')`);
    expect(await repos.settings.get('auto_open_linkedin')).toBe(true);
    expect(await repos.settings.getAll()).toEqual({
      ...SETTINGS_DEFAULTS,
      morning_reminder: { enabled: false, time: '09:30' },
      own_linkedin_url: 'https://www.linkedin.com/in/onni/',
    });
  });

  it('first_launch_date is set once', async () => {
    const { repos } = await setup();
    expect(await repos.settings.ensureFirstLaunchDate('2026-11-29')).toBe('2026-11-29');
    expect(await repos.settings.ensureFirstLaunchDate('2026-12-01')).toBe('2026-11-29');
  });

  it('dismissed suggestions are stored once and listed (SPEC §3.7-d)', async () => {
    const { repos } = await setup();
    await repos.settings.dismissSuggestion('event:i1:e1');
    await repos.settings.dismissSuggestion('event:i1:e1');
    await repos.settings.dismissSuggestion('name:i2:p1');
    expect(await repos.settings.listDismissed()).toEqual(['event:i1:e1', 'name:i2:p1']);
  });
});
