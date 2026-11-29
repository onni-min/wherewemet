import { guessNameFromSlug } from './nameGuess';

describe('guessNameFromSlug', () => {
  it.each([
    ['aino-virtanen-3b2a1b14', 'Aino Virtanen'],
    ['aino-virtanen', 'Aino Virtanen'],
    ['matti-järvinen-123abc4', 'Matti Järvinen'],
    ['äino-öhman', 'Äino Öhman'],
    ['aino', 'Aino'],
    ['aino-virtanen-2', 'Aino Virtanen'],
    ['aino-virtanen-xyz12', 'Aino Virtanen Xyz12'], // 5 chars with a digit, not hex: kept
    ['aino-virtanen-ab12f', 'Aino Virtanen'], // hex, length 5
    ['aino-virtanen-face', 'Aino Virtanen Face'], // hex but only 4 long: kept
    ['3b2a1b14', ''], // ID only
    ['ainovirtanenreaktorhelsinki', ''], // one token over 20 characters
    ['ainovirtanenreaktor', 'Ainovirtanenreaktor'], // exactly 19: kept
    ['ainovirtanenreaktorhelsinki-3b2a1b14', ''], // long token left after dropping the ID
    ['aino--virtanen', 'Aino Virtanen'],
    ['-', ''],
    ['', ''],
    ['pub/aino-virtanen/12/345/678', 'Aino Virtanen'],
    ['istanbul', 'Istanbul'], // no locale-dependent casing
  ])('%j -> %j', (slug, expected) => {
    expect(guessNameFromSlug(slug)).toBe(expected);
  });
});
