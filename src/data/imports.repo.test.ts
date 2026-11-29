import type { ImportedConnectionInput } from '@/core/import/types';

import { setup } from './__tests__/helpers';

const rows: ImportedConnectionInput[] = [
  {
    source: 'csv',
    dedupeKey: 'aino-v',
    slug: 'aino-v',
    firstName: 'Aino',
    lastName: 'Virtanen',
    company: 'Reaktor',
    connectedOn: '2026-11-28',
  },
  {
    source: 'csv',
    dedupeKey: 'name:mikko|k|2026-11-27',
    firstName: 'Mikko',
    lastName: 'K',
    connectedOn: '2026-11-27',
  },
  { source: 'csv', dedupeKey: 'x', firstName: '  ', lastName: 'NoFirst' },
];

describe('imports repo', () => {
  it('imports, then a second identical import changes nothing (SPEC §3.7-a)', async () => {
    const { repos, changes } = await setup();
    expect(await repos.imports.upsertImported(rows)).toEqual({
      imported: 2,
      updated: 0,
      skipped: 1,
    });
    const before = await repos.imports.listImported();
    changes.length = 0;
    expect(await repos.imports.upsertImported(rows)).toEqual({
      imported: 0,
      updated: 0,
      skipped: 1,
    });
    expect(changes).toEqual([]);
    expect(await repos.imports.listImported()).toEqual(before);
    expect(before.map((r) => r.firstName)).toEqual(['Aino', 'Mikko']);
  });

  it('updates changed fields but never erases known ones', async () => {
    const { repos } = await setup();
    await repos.imports.upsertImported(rows);
    const res = await repos.imports.upsertImported([
      {
        source: 'dma',
        dedupeKey: 'aino-v',
        slug: 'aino-v',
        firstName: 'Aino',
        lastName: 'Virtanen',
        position: 'CTO',
      },
    ]);
    expect(res).toEqual({ imported: 0, updated: 1, skipped: 0 });
    const aino = (await repos.imports.listImported()).find((r) => r.dedupeKey === 'aino-v');
    expect(aino).toMatchObject({
      source: 'csv',
      company: 'Reaktor',
      position: 'CTO',
      connectedOn: '2026-11-28',
    });
  });

  it('links an imported row to a person and unlinks it', async () => {
    const { repos } = await setup();
    await repos.imports.upsertImported(rows);
    const p = (await repos.people.upsertFromCapture({ slug: 'aino-v', displayName: 'Aino' }))
      .person;
    const [first] = await repos.imports.listImported();
    await repos.imports.linkImportedToPerson(first!.id, p.id);
    expect((await repos.imports.listImported())[0]?.personId).toBe(p.id);
    await repos.imports.linkImportedToPerson(first!.id, null);
    expect((await repos.imports.listImported())[0]?.personId).toBeNull();
  });
});
