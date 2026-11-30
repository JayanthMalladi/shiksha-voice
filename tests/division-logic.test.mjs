import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { classifyDivision } from '../js/division-logic.js';

describe('classifyDivision', () => {
  it('recognizes the exact Hindi misconception and digit ASR variants', () => {
    const expected = { kind: 'swapped', answer: 6 };
    assert.deepEqual(classifyDivision('मैंने छह-छह के चार ढेर बनाए, इसलिए हर बच्चे को छह टॉफियाँ मिलेंगी।', 'first'), expected);
    assert.deepEqual(classifyDivision('मैंने ४ ढेर में ६-६ टॉफियां रखीं इसलिए हर बच्चे को ६ टॉफियां मिलेंगी।', 'first'), expected);
    assert.deepEqual(classifyDivision('maine 6 6 ke 4 dher banaye har bacche ko 6 toffee', 'first'), expected);
    assert.deepEqual(classifyDivision('4 groups of 6, 6 each', 'first'), expected);
  });

  it('accepts correct grouping in Hindi, Hinglish, and English', () => {
    const expected = { kind: 'correct', answer: 5 };
    assert.deepEqual(classifyDivision('हर बच्चे को पाँच टॉफियाँ मिलेंगी, क्योंकि सात बच्चों को पाँच-पाँच देने पर पैंतीस टॉफियाँ होती हैं।', 'transfer'), expected);
    assert.deepEqual(classifyDivision('७ बच्चों को ५-५ देने पर ३५ होती हैं', 'transfer'), expected);
    assert.deepEqual(classifyDivision('saat groups mein paanch each', 'transfer'), expected);
    assert.deepEqual(classifyDivision('5 candies for each child because 7 × 5 = 35', 'transfer'), expected);
    assert.deepEqual(classifyDivision('5 candies each because 7 × 5 = 35', 'transfer'), expected);
    assert.deepEqual(classifyDivision('छह बच्चों को चार-चार टॉफियाँ', 'first'), { kind: 'correct', answer: 4 });
    assert.deepEqual(classifyDivision('6 groups of 4 candies', 'first'), { kind: 'correct', answer: 4 });
  });

  it('asks for reasoning when the transcript lacks an explicit connection', () => {
    for (const phrase of [
      '4', 'हर बच्चे को छह टॉफियाँ मिलेंगी क्योंकि चार और छह', '4 x 6 = 24',
      '4 groups of 6', 'चार ढेर में छह-छह टॉफियाँ',
    ]) {
      assert.deepEqual(classifyDivision(phrase, 'first'), { kind: 'clarify', answer: null }, phrase);
    }
  });

  it('clarifies contradictions and distinguishes a concrete wrong attempt', () => {
    for (const phrase of [
      'no, 6 groups of 4', 'not 6 each, four each for 6 kids',
      'हर बच्चे को छह, नहीं चार टॉफियाँ', '6 groups of 4, 5 each', '4 each, 5 each',
    ]) {
      assert.deepEqual(classifyDivision(phrase, 'first'), { kind: 'clarify', answer: null }, phrase);
    }
    assert.deepEqual(classifyDivision('6 groups of 5 candies', 'first'), { kind: 'incorrect', answer: 5 });
  });
});
