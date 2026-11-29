import { collapseWhitespace } from './index';

describe('collapseWhitespace', () => {
  it.each([
    ['', ''],
    ['  a  ', 'a'],
    ['a \n\t b', 'a b'],
  ])('%j -> %j', (input, expected) => {
    expect(collapseWhitespace(input)).toBe(expected);
  });
});
