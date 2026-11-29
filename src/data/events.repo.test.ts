import { ActiveEventExistsError, NotFoundError } from './errors';
import { HOUR, setup } from './__tests__/helpers';

describe('events repo', () => {
  it('starts an event with auto-end from settings', async () => {
    const { repos, clock, changes } = await setup();
    const e = await repos.events.startEvent({
      name: '  Slush afterparty ',
      placeName: 'Kaapelitehdas',
    });
    expect(e).toMatchObject({
      name: 'Slush afterparty',
      placeName: 'Kaapelitehdas',
      startedAt: clock.t,
      endedAt: null,
      autoEndAt: clock.t + 12 * HOUR,
    });
    expect(changes).toEqual([{ tables: ['events'] }]);
    await repos.events.endEvent(e.id);
    await repos.settings.set('auto_end_hours', 6);
    const e2 = await repos.events.startEvent({
      name: 'B',
      startedAt: clock.t - HOUR,
      lat: 60.1,
      lng: 24.9,
      accuracyM: 12,
    });
    expect(e2).toMatchObject({
      autoEndAt: clock.t + 5 * HOUR,
      lat: 60.1,
      lng: 24.9,
      accuracyM: 12,
    });
  });

  it('rejects an empty name', async () => {
    const { repos } = await setup();
    await expect(repos.events.startEvent({ name: '  ' })).rejects.toThrow(RangeError);
  });

  it('allows only one active event (repo check)', async () => {
    const { repos } = await setup();
    const a = await repos.events.startEvent({ name: 'A' });
    const err = await repos.events.startEvent({ name: 'B' }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ActiveEventExistsError);
    expect((err as ActiveEventExistsError).active.id).toBe(a.id);
  });

  it('allows only one active event (enforced by the DB itself, SPEC §3.2-c)', async () => {
    const { db } = await setup();
    const insert = (id: string) =>
      db.run(
        `INSERT INTO events (id, name, started_at, ended_at, auto_end_at, created_at, updated_at)
         VALUES (?, 'x', 0, NULL, 1, 0, 0)`,
        [id],
      );
    await insert('a');
    await expect(insert('b')).rejects.toThrow(/UNIQUE/);
    await db.run('UPDATE events SET ended_at = 1');
    await insert('b');
  });

  it('auto-ends at auto_end_at, not at the time it is noticed (SPEC §3.5-a)', async () => {
    const { repos, clock } = await setup();
    const e = await repos.events.startEvent({ name: 'A' });
    clock.t += 11 * HOUR;
    expect((await repos.events.getActiveEvent())?.id).toBe(e.id);
    clock.t += 30 * HOUR;
    expect(await repos.events.getActiveEvent()).toBeNull();
    expect((await repos.events.getEvent(e.id))?.endedAt).toBe(e.autoEndAt);
  });

  it('applyAutoEnd returns the event it ended, once', async () => {
    const { repos, clock } = await setup();
    const e = await repos.events.startEvent({ name: 'A' });
    expect(await repos.events.applyAutoEnd()).toBeNull();
    clock.t += 13 * HOUR;
    expect((await repos.events.applyAutoEnd())?.id).toBe(e.id);
    expect(await repos.events.applyAutoEnd()).toBeNull();
  });

  it('starting a new event first auto-ends an expired one', async () => {
    const { repos, clock } = await setup();
    const a = await repos.events.startEvent({ name: 'A' });
    clock.t += 13 * HOUR;
    const b = await repos.events.startEvent({ name: 'B' });
    expect((await repos.events.getEvent(a.id))?.endedAt).toBe(a.autoEndAt);
    expect((await repos.events.getActiveEvent())?.id).toBe(b.id);
  });

  it('endEvent is idempotent and checks the id', async () => {
    const { repos, clock } = await setup();
    const e = await repos.events.startEvent({ name: 'A' });
    clock.t += HOUR;
    const ended = await repos.events.endEvent(e.id);
    expect(ended.endedAt).toBe(clock.t);
    clock.t += HOUR;
    expect((await repos.events.endEvent(e.id)).endedAt).toBe(ended.endedAt);
    await expect(repos.events.endEvent('nope')).rejects.toThrow(NotFoundError);
  });

  it('lists events newest first with people counts', async () => {
    const { repos, clock } = await setup();
    const a = await repos.events.startEvent({ name: 'A' });
    const { person } = await repos.people.upsertFromCapture({ slug: 'aino', displayName: 'Aino' });
    await repos.encounters.addEncounter({ personId: person.id, eventId: a.id, source: 'qr' });
    await repos.encounters.addEncounter({ personId: person.id, eventId: a.id, source: 'manual' });
    await repos.events.endEvent(a.id);
    clock.t += 24 * HOUR;
    await repos.events.startEvent({ name: 'B' });
    const list = await repos.events.listEvents();
    expect(list.map((e) => [e.name, e.peopleCount])).toEqual([
      ['B', 0],
      ['A', 1],
    ]);
  });

  it('updates and deletes; deleting keeps encounters as unfiled', async () => {
    const { repos } = await setup();
    const e = await repos.events.startEvent({ name: 'A' });
    const { person } = await repos.people.upsertFromCapture({ slug: 'aino', displayName: 'Aino' });
    const enc = await repos.encounters.addEncounter({
      personId: person.id,
      eventId: e.id,
      source: 'qr',
    });
    expect((await repos.events.updateEvent(e.id, { name: 'Renamed', notes: 'n' })).name).toBe(
      'Renamed',
    );
    expect((await repos.events.updateEvent(e.id, {})).name).toBe('Renamed');
    await expect(repos.events.updateEvent(e.id, { name: ' ' })).rejects.toThrow(RangeError);
    await expect(repos.events.updateEvent('nope', { notes: 'x' })).rejects.toThrow(NotFoundError);
    await repos.events.deleteEvent(e.id);
    expect(await repos.events.getEvent(e.id)).toBeNull();
    expect((await repos.encounters.getEncounter(enc.id))?.eventId).toBeNull();
    expect((await repos.people.getPerson(person.id))?.searchText).not.toContain('renamed');
  });

  it('recentEventNames: distinct, most recent first, limited', async () => {
    const { repos, clock } = await setup();
    for (const name of ['Meetup', 'Slush', 'Meetup', 'A', 'B', 'C', 'D']) {
      const e = await repos.events.startEvent({ name });
      await repos.events.endEvent(e.id);
      clock.t += HOUR;
    }
    expect(await repos.events.recentEventNames()).toEqual(['D', 'C', 'B', 'A', 'Meetup']);
    expect(await repos.events.recentEventNames(2)).toEqual(['D', 'C']);
  });
});
