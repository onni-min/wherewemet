import { matchesQuery, matchesTokens, normalizeForSearch, queryTokens } from './text';

describe('normalizeForSearch', () => {
  it.each([
    ['  Äino   Järvinen ', 'aino jarvinen'],
    ['ÅSA ÖHMAN', 'asa ohman'],
    ['järvinen', 'jarvinen'], // NFD input
    ['järvinen', 'jarvinen'], // NFC input
    ['Line\nbreak\ttab', 'line break tab'],
    ['', ''],
  ])('%j -> %j', (input, expected) => {
    expect(normalizeForSearch(input)).toBe(expected);
  });
});

describe('matchesQuery', () => {
  it.each([
    ['Äino Järvinen', 'jarv', true],
    ['Aino Järvinen', 'AINO', true],
    ['aino jarvinen', 'Äino', true],
    ['Aino Järvinen Reaktor', 'reak aino', true],
    ['Aino', 'aino x', false],
    ['Aino', '', true],
    ['Aino', '   ', true],
  ])('%j matches %j: %s', (text, query, expected) => {
    expect(matchesQuery(text, query)).toBe(expected);
  });
});

describe('queryTokens / matchesTokens', () => {
  it('tokenizes once and matches pre-normalized text', () => {
    expect(queryTokens(' Jär  AINO ')).toEqual(['jar', 'aino']);
    expect(queryTokens('')).toEqual([]);
    expect(matchesTokens('aino jarvinen', ['jar', 'aino'])).toBe(true);
    expect(matchesTokens('aino', [])).toBe(true);
  });
});
