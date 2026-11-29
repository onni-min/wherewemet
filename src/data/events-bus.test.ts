import { createDbEvents } from './events-bus';

it('delivers changes and unsubscribes', () => {
  const bus = createDbEvents();
  const got: string[][] = [];
  const off = bus.on('change', (c) => got.push(c.tables));
  bus.emit('change', { tables: ['people'] });
  off();
  bus.emit('change', { tables: ['events'] });
  expect(got).toEqual([['people']]);
});
