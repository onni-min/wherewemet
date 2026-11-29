import { NotFoundError } from './errors';
import { HOUR, setup } from './__tests__/helpers';

describe('encounters repo', () => {
  it('adds, lists for an event in capture order, and for a person newest first', async () => {
    const { repos, clock, changes } = await setup();
    const ev = await repos.events.startEvent({ name: 'Slush', placeName: 'Kaapelitehdas' });
    const a = (
      await repos.people.upsertFromCapture({ slug: 'a', displayName: 'A', company: 'Reaktor' })
    ).person;
    const b = (await repos.people.upsertFromCapture({ slug: 'b', displayName: 'B' })).person;
    changes.length = 0;
    const e1 = await repos.encounters.addEncounter({
      personId: a.id,
      eventId: ev.id,
      source: 'qr',
      note: '  hi  ',
    });
    expect(changes).toEqual([{ tables: ['encounters', 'people'] }]);
    expect(e1).toMatchObject({ metAt: clock.t, note: 'hi', source: 'qr', lat: null });
    clock.t += HOUR;
    await repos.encounters.addEncounter({
      personId: b.id,
      eventId: ev.id,
      source: 'paste',
      note: '  ',
    });
    clock.t += HOUR;
    await repos.encounters.addEncounter({ personId: a.id, source: 'manual', metAt: clock.t });

    const forEvent = await repos.encounters.listForEvent(ev.id);
    expect(forEvent.map((e) => [e.person.displayName, e.note])).toEqual([
      ['A', 'hi'],
      ['B', null],
    ]);
    expect(forEvent[0]?.person).toEqual({
      id: a.id,
      slug: 'a',
      displayName: 'A',
      company: 'Reaktor',
      position: null,
      connectionStatus: 'unknown',
    });
    const forA = await repos.encounters.listForPerson(a.id);
    expect(forA.map((e) => [e.eventName, e.eventPlaceName])).toEqual([
      [null, null],
      ['Slush', 'Kaapelitehdas'],
    ]);
    expect((await repos.encounters.listUnfiled()).map((e) => e.person.id)).toEqual([a.id]);
  });

  it('findInEvent finds a re-scan in the same event (SPEC §3.3)', async () => {
    const { repos } = await setup();
    const ev = await repos.events.startEvent({ name: 'Slush' });
    const a = (await repos.people.upsertFromCapture({ slug: 'a', displayName: 'A' })).person;
    expect(await repos.encounters.findInEvent(a.id, ev.id)).toBeNull();
    const e = await repos.encounters.addEncounter({ personId: a.id, eventId: ev.id, source: 'qr' });
    expect((await repos.encounters.findInEvent(a.id, ev.id))?.id).toBe(e.id);
  });

  it('late location fill (SPEC §3.3-e) and moving between events', async () => {
    const { repos } = await setup();
    const ev = await repos.events.startEvent({ name: 'Slush' });
    const a = (await repos.people.upsertFromCapture({ slug: 'a', displayName: 'A' })).person;
    const e = await repos.encounters.addEncounter({ personId: a.id, source: 'qr' });
    expect(
      await repos.encounters.updateEncounter(e.id, { lat: 60.16, lng: 24.93, accuracyM: 8 }),
    ).toMatchObject({
      lat: 60.16,
      lng: 24.93,
      accuracyM: 8,
    });
    expect((await repos.encounters.moveToEvent(e.id, ev.id)).eventId).toBe(ev.id);
    expect((await repos.people.getPerson(a.id))?.searchText).toContain('slush');
    expect((await repos.encounters.moveToEvent(e.id, null)).eventId).toBeNull();
    expect((await repos.people.getPerson(a.id))?.searchText).not.toContain('slush');
    await expect(repos.encounters.updateEncounter('nope', { note: 'x' })).rejects.toThrow(
      NotFoundError,
    );
  });

  it('deleteEncounter updates search text; deleting a missing one is a no-op', async () => {
    const { repos } = await setup();
    const a = (await repos.people.upsertFromCapture({ slug: 'a', displayName: 'A' })).person;
    const e = await repos.encounters.addEncounter({ personId: a.id, source: 'qr', note: 'robots' });
    expect((await repos.people.getPerson(a.id))?.searchText).toBe('a robots');
    await repos.encounters.deleteEncounter(e.id);
    await repos.encounters.deleteEncounter(e.id);
    expect((await repos.people.getPerson(a.id))?.searchText).toBe('a');
  });

  it('rejects an encounter for a missing person (foreign key)', async () => {
    const { repos } = await setup();
    await expect(repos.encounters.addEncounter({ personId: 'nope', source: 'qr' })).rejects.toThrow(
      /FOREIGN KEY/,
    );
  });
});
