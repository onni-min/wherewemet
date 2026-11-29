import { NotFoundError } from './errors';
import { normalizeTags } from './people.repo';
import { HOUR, setup } from './__tests__/helpers';

describe('people repo', () => {
  it('upsertFromCapture never creates two people for one slug (SPEC §3.3-d)', async () => {
    const { repos } = await setup();
    const a = await repos.people.upsertFromCapture({ slug: 'aino-v', displayName: 'Aino V' });
    const b = await repos.people.upsertFromCapture({ slug: 'aino-v', displayName: 'Someone else' });
    expect(a.created).toBe(true);
    expect(b.created).toBe(false);
    expect(b.person.id).toBe(a.person.id);
    expect(b.person.displayName).toBe('Aino V');
    expect(await repos.people.searchPeople()).toHaveLength(1);
  });

  it('the DB itself rejects a duplicate slug', async () => {
    const { db } = await setup();
    const ins = (id: string) =>
      db.run(`INSERT INTO people (id, slug, created_at, updated_at) VALUES (?, 'x', 0, 0)`, [id]);
    await ins('a');
    await expect(ins('b')).rejects.toThrow(/UNIQUE/);
  });

  it('fills an empty display name on a re-capture', async () => {
    const { repos } = await setup();
    const a = await repos.people.upsertFromCapture({ slug: 'x', displayName: '' });
    const b = await repos.people.upsertFromCapture({ slug: 'x', displayName: 'Xavier' });
    expect(b.person).toMatchObject({ id: a.person.id, displayName: 'Xavier' });
    expect(b.person.searchText).toBe('xavier');
  });

  it('dedupes a pending short link; a slug clears pending_url', async () => {
    const { repos } = await setup();
    const a = await repos.people.upsertFromCapture({
      pendingUrl: 'https://lnkd.in/abc',
      displayName: 'A',
    });
    const b = await repos.people.upsertFromCapture({
      pendingUrl: 'https://lnkd.in/abc',
      displayName: 'A',
    });
    expect(b.person.id).toBe(a.person.id);
    expect((await repos.people.findByPendingUrl('https://lnkd.in/abc'))?.id).toBe(a.person.id);
    expect(await repos.people.findByPendingUrl('https://lnkd.in/zzz')).toBeNull();
    const c = await repos.people.upsertFromCapture({
      slug: 'c',
      pendingUrl: 'https://lnkd.in/c',
      displayName: 'C',
    });
    expect(c.person).toMatchObject({ slug: 'c', pendingUrl: null });
  });

  it('allows people without a slug, each distinct', async () => {
    const { repos } = await setup();
    const a = await repos.people.upsertFromCapture({ displayName: 'Mikko' });
    const b = await repos.people.upsertFromCapture({ displayName: 'Mikko' });
    expect(a.person.id).not.toBe(b.person.id);
  });

  it('findBySlug / getPerson / updatePerson', async () => {
    const { repos, clock } = await setup();
    const { person } = await repos.people.upsertFromCapture({
      slug: 'x',
      displayName: 'X',
      company: 'Reaktor',
    });
    expect((await repos.people.findBySlug('x'))?.id).toBe(person.id);
    expect(await repos.people.findBySlug('nope')).toBeNull();
    clock.t += 1000;
    const u = await repos.people.updatePerson(person.id, {
      displayName: 'Xavier',
      notes: 'Robotics',
      connectionStatus: 'connected',
      connectedOn: '2026-11-28',
    });
    expect(u).toMatchObject({
      displayName: 'Xavier',
      company: 'Reaktor',
      connectionStatus: 'connected',
      updatedAt: clock.t,
    });
    expect(u.searchText).toBe('xavier reaktor robotics');
    await expect(repos.people.updatePerson('nope', { notes: 'x' })).rejects.toThrow(NotFoundError);
  });

  it('setTags normalizes and replaces; listTags orders by use', async () => {
    const { repos } = await setup();
    const a = (await repos.people.upsertFromCapture({ slug: 'a', displayName: 'A' })).person;
    const b = (await repos.people.upsertFromCapture({ slug: 'b', displayName: 'B' })).person;
    expect(await repos.people.setTags(a.id, [' robotics ', 'Robotics', '', 'vc  fund'])).toEqual([
      'robotics',
      'vc fund',
    ]);
    await repos.people.setTags(b.id, ['robotics']);
    expect(await repos.people.getTags(a.id)).toEqual(['robotics', 'vc fund']);
    expect(await repos.people.listTags()).toEqual(['robotics', 'vc fund']);
    await repos.people.setTags(a.id, ['design']);
    expect(await repos.people.getTags(a.id)).toEqual(['design']);
    expect((await repos.people.getPerson(a.id))?.searchText).toBe('a design');
    await expect(repos.people.setTags('nope', ['x'])).rejects.toThrow(NotFoundError);
  });

  it('normalizeTags', () => {
    expect(normalizeTags(['Äi', 'ai', ' b '])).toEqual(['Äi', 'b']);
  });

  it('deletePerson cascades to encounters and tags; import links are cleared', async () => {
    const { repos, db } = await setup();
    const { person } = await repos.people.upsertFromCapture({ slug: 'x', displayName: 'X' });
    await repos.encounters.addEncounter({ personId: person.id, source: 'qr' });
    await repos.people.setTags(person.id, ['t']);
    await repos.imports.upsertImported([
      { source: 'csv', dedupeKey: 'x', slug: 'x', firstName: 'X', lastName: 'Y' },
    ]);
    const [imp] = await repos.imports.listImported();
    await repos.imports.linkImportedToPerson(imp!.id, person.id);
    await repos.people.deletePerson(person.id);
    expect(await db.get('SELECT COUNT(*) AS c FROM encounters')).toEqual({ c: 0 });
    expect(await db.get('SELECT COUNT(*) AS c FROM person_tags')).toEqual({ c: 0 });
    expect((await repos.imports.listImported())[0]?.personId).toBeNull();
  });

  it('mergePeople moves encounters, tags and import links and fills empty fields', async () => {
    const { repos, clock } = await setup();
    const ev = await repos.events.startEvent({ name: 'Slush' });
    const keep = (
      await repos.people.upsertFromCapture({ displayName: 'Aino', notes: 'met at bar' })
    ).person;
    const drop = (
      await repos.people.upsertFromCapture({
        slug: 'aino-v',
        displayName: 'Aino Virtanen',
        company: 'Reaktor',
      })
    ).person;
    await repos.people.updatePerson(drop.id, {
      notes: 'robotics',
      connectionStatus: 'connected',
      connectedOn: '2026-11-28',
    });
    await repos.people.setTags(keep.id, ['a']);
    await repos.people.setTags(drop.id, ['a', 'b']);
    await repos.encounters.addEncounter({ personId: keep.id, source: 'manual' });
    clock.t += HOUR;
    await repos.encounters.addEncounter({
      personId: drop.id,
      eventId: ev.id,
      source: 'qr',
      note: 'robot arm',
    });
    await repos.imports.upsertImported([
      {
        source: 'csv',
        dedupeKey: 'aino-v',
        slug: 'aino-v',
        firstName: 'Aino',
        lastName: 'Virtanen',
      },
    ]);
    const [imp] = await repos.imports.listImported();
    await repos.imports.linkImportedToPerson(imp!.id, drop.id);

    const m = await repos.people.mergePeople(keep.id, drop.id);
    expect(m).toMatchObject({
      id: keep.id,
      slug: 'aino-v',
      displayName: 'Aino',
      company: 'Reaktor',
      notes: 'met at bar\n\nrobotics',
      connectionStatus: 'connected',
      connectedOn: '2026-11-28',
    });
    expect(await repos.people.getPerson(drop.id)).toBeNull();
    expect(await repos.people.getTags(keep.id)).toEqual(['a', 'b']);
    expect(await repos.encounters.listForPerson(keep.id)).toHaveLength(2);
    expect((await repos.imports.listImported())[0]?.personId).toBe(keep.id);
    expect(m.searchText).toContain('slush');
    expect(m.searchText).toContain('robot arm');
  });

  it('mergePeople guards', async () => {
    const { repos } = await setup();
    const a = (await repos.people.upsertFromCapture({ displayName: 'A' })).person;
    await expect(repos.people.mergePeople(a.id, a.id)).rejects.toThrow(RangeError);
    await expect(repos.people.mergePeople(a.id, 'nope')).rejects.toThrow(NotFoundError);
    await expect(repos.people.mergePeople('nope', a.id)).rejects.toThrow(NotFoundError);
  });

  it('mergePeople keeps a pending short link when neither has a slug', async () => {
    const { repos } = await setup();
    const a = (await repos.people.upsertFromCapture({ displayName: '' })).person;
    const b = (
      await repos.people.upsertFromCapture({ pendingUrl: 'https://lnkd.in/x', displayName: 'B' })
    ).person;
    expect(await repos.people.mergePeople(a.id, b.id)).toMatchObject({
      pendingUrl: 'https://lnkd.in/x',
      displayName: 'B',
      notes: null,
      connectionStatus: 'unknown',
    });
  });
});

describe('searchPeople (SPEC §3.9)', () => {
  async function seeded() {
    const s = await setup();
    const { repos, clock } = s;
    const slush = await repos.events.startEvent({
      name: 'Slush afterparty',
      placeName: 'Kaapelitehdas',
    });
    const aino = (
      await repos.people.upsertFromCapture({
        slug: 'aino',
        displayName: 'Äino Järvinen',
        company: 'Reaktor',
      })
    ).person;
    await repos.encounters.addEncounter({
      personId: aino.id,
      eventId: slush.id,
      source: 'qr',
      note: 'Wants intro to Nao',
    });
    await repos.people.setTags(aino.id, ['robotics']);
    clock.t += HOUR;
    const mikko = (await repos.people.upsertFromCapture({ slug: 'mikko', displayName: 'Mikko K' }))
      .person;
    await repos.encounters.addEncounter({ personId: mikko.id, source: 'manual' });
    await repos.people.updatePerson(mikko.id, { connectionStatus: 'connected' });
    const nobody = (await repos.people.upsertFromCapture({ displayName: 'Never met 100%_x' }))
      .person;
    return { ...s, slush, aino, mikko, nobody };
  }
  const names = (list: { displayName: string }[]) => list.map((p) => p.displayName);

  it('no query: everyone, last encounter first, never-met last', async () => {
    const { repos } = await seeded();
    expect(names(await repos.people.searchPeople())).toEqual([
      'Mikko K',
      'Äino Järvinen',
      'Never met 100%_x',
    ]);
  });

  it.each([
    ['aino', ['Äino Järvinen']],
    ['jarvinen', ['Äino Järvinen']],
    ['JÄRV', ['Äino Järvinen']],
    ['reaktor', ['Äino Järvinen']],
    ['nao', ['Äino Järvinen']], // encounter note
    ['slush', ['Äino Järvinen']], // event name
    ['kaapelitehdas', ['Äino Järvinen']], // place name
    ['robotics', ['Äino Järvinen']], // tag
    ['aino slush', ['Äino Järvinen']],
    ['aino mikko', []],
    ['%', ['Never met 100%_x']], // LIKE wildcards are literal
    ['_', ['Never met 100%_x']],
    ['zzz', []],
  ])('%j', async (query, expected) => {
    const { repos } = await seeded();
    expect(names(await repos.people.searchPeople(query))).toEqual(expected);
  });

  it('filters', async () => {
    const { repos } = await seeded();
    expect(names(await repos.people.searchPeople('', { unfiled: true }))).toEqual(['Mikko K']);
    expect(names(await repos.people.searchPeople('', { noNote: true }))).toEqual([
      'Mikko K',
      'Never met 100%_x',
    ]);
    expect(names(await repos.people.searchPeople('', { notConnected: true }))).toEqual([
      'Äino Järvinen',
      'Never met 100%_x',
    ]);
    expect(names(await repos.people.searchPeople('', { tag: 'robotics' }))).toEqual([
      'Äino Järvinen',
    ]);
    expect(names(await repos.people.searchPeople('aino', { unfiled: true }))).toEqual([]);
  });

  it('renaming an event updates its people’s search text', async () => {
    const { repos, slush } = await seeded();
    await repos.events.updateEvent(slush.id, { name: 'Arctic15' });
    expect(names(await repos.people.searchPeople('arctic15'))).toEqual(['Äino Järvinen']);
    expect(names(await repos.people.searchPeople('slush'))).toEqual([]);
  });

  it('is fast enough for 2,000 people and 5,000 encounters (SPEC §8)', async () => {
    const { repos, db } = await setup();
    await db.tx(async (t) => {
      for (let i = 0; i < 2000; i++) {
        await t.run(
          `INSERT INTO people (id, display_name, search_text, created_at, updated_at) VALUES (?, ?, ?, 0, 0)`,
          [`p${i}`, `Person ${i}`, `person ${i} company${i % 50} note${i % 7}`],
        );
      }
      for (let i = 0; i < 5000; i++) {
        await t.run(
          `INSERT INTO encounters (id, person_id, met_at, source, created_at, updated_at) VALUES (?, ?, ?, 'qr', 0, 0)`,
          [`e${i}`, `p${i % 2000}`, i],
        );
      }
    });
    const t0 = performance.now();
    const res = await repos.people.searchPeople('company7 note3');
    const ms = performance.now() - t0;
    expect(res.length).toBeGreaterThan(0);
    expect(ms).toBeLessThan(100);
  });
});
