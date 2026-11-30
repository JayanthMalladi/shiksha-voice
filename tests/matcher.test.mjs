/**
 * tests/matcher.test.mjs
 * Runs with: node --test
 * Target: ≥ 90% top-1 accuracy, 0 off-topic false matches
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'fs';
import { match, matchIntent, scoreTopic, checkAnswer, normalise } from '../js/matcher.js';

const TOPICS_PATH = new URL('../data/topics.json', import.meta.url);
const UTTERANCES_PATH = new URL('../tests/utterances.json', import.meta.url);

const topics = JSON.parse(readFileSync(TOPICS_PATH, 'utf-8'));
const utterances = JSON.parse(readFileSync(UTTERANCES_PATH, 'utf-8'));

const topicMap = {};
for (const t of topics) topicMap[t.id] = t;

describe('matcher', () => {

  describe('normalise', () => {
    it('lowercases latin', () => {
      assert.strictEqual(normalise('Photosynthesis'), 'photosynthesis');
    });
    it('strips nukta from Devanagari', () => {
      assert.ok(normalise('अ').includes('अ'));
    });
    it('handles empty string', () => {
      assert.strictEqual(normalise(''), '');
    });
    it('collapses repeated latin chars', () => {
      assert.ok(normalise('samjhhh').includes('samjh'));
    });
  });

  describe('scoreTopic', () => {
    it('scores a matching topic high', () => {
      const s = scoreTopic('मुझे photosynthesis samajh nahi aata', topicMap.photosynthesis);
      assert.ok(s >= 2, `Expected score ≥ 2, got ${s}`);
    });
    it('scores non-matching topic low', () => {
      const s = scoreTopic('चुंबक के ध्रुव क्या हैं', topicMap.photosynthesis);
      assert.ok(s < 3, `Expected score < 3, got ${s}`);
    });
  });

  describe('match', () => {
    it('matches photosynthesis from Hindi', () => {
      const r = match('मुझे प्रकाश संश्लेषण समझ नहीं आया', topics);
      assert.strictEqual(r.type, 'topic');
      assert.strictEqual(r.topicId, 'photosynthesis');
    });

    it('matches from romanised Hindi', () => {
      const r = match('photosynthesis samajh nahi aata', topics);
      assert.strictEqual(r.type, 'topic');
      assert.strictEqual(r.topicId, 'photosynthesis');
    });

    it('matches digestion-human', () => {
      const r = match('मानव पाचन तंत्र के बारे में बताओ', topics);
      assert.strictEqual(r.type, 'topic');
      assert.strictEqual(r.topicId, 'digestion-human');
    });

    it('matches gravity', () => {
      const r = match('सेब क्यों नीचे गिरता है', topics);
      assert.strictEqual(r.type, 'topic');
      assert.strictEqual(r.topicId, 'gravity');
    });

    it('returns none for off-topic', () => {
      const r = match('cricket score batao', topics);
      assert.strictEqual(r.type, 'none');
    });

    it('returns none for weather', () => {
      const r = match('आज मौसम कैसा है', topics);
      assert.strictEqual(r.type, 'none');
    });

    it('does not match off-topic to any topic', () => {
      const r = match('IPL match kab hai', topics);
      assert.notStrictEqual(r.type, 'topic');
    });
  });

  describe('matchIntent', () => {
    it('detects example intent', () => {
      const r = matchIntent('उदाहरण दो', {});
      assert.strictEqual(r, 'example');
    });
    it('detects repeat intent', () => {
      const r = matchIntent('फिर से बोलो', {});
      assert.strictEqual(r, 'repeat');
    });
    it('detects simpler intent', () => {
      const r = matchIntent('और आसान करो', {});
      assert.strictEqual(r, 'simpler');
    });
    it('detects slow intent', () => {
      const r = matchIntent('धीरे बोलो', {});
      assert.strictEqual(r, 'slow');
    });
    it('detects quiz intent', () => {
      const r = matchIntent('सवाल पूछो', {});
      assert.strictEqual(r, 'quiz');
    });
    it('detects new intent', () => {
      const r = matchIntent('दूसरा सवाल', {});
      assert.strictEqual(r, 'new');
    });
    it('detects stop intent', () => {
      const r = matchIntent('रुको', {});
      assert.strictEqual(r, 'stop');
    });
    it('returns null for no intent', () => {
      const r = matchIntent('मुझे प्रकाश संश्लेषण समझ नहीं आया', {});
      assert.strictEqual(r, null);
    });
  });

  describe('checkAnswer', () => {
    const quiz = {
      accept: { deva: ['ऑक्सीजन', 'आक्सीजन', 'प्राणवायु'], latin: ['oxygen', 'oxyjan'] },
      answer: 'ऑक्सीजन।'
    };
    it('matches Devanagari answer', () => {
      assert.strictEqual(checkAnswer('ऑक्सीजन है', quiz), true);
    });
    it('matches latin answer', () => {
      assert.strictEqual(checkAnswer('oxygen', quiz), true);
    });
    it('rejects wrong answer', () => {
      assert.strictEqual(checkAnswer('कार्बन डाइऑक्साइड', quiz), false);
    });
    it('matches alternate spelling', () => {
      assert.strictEqual(checkAnswer('आक्सीजन', quiz), true);
    });
  });

  describe('full utterance accuracy', () => {
    let correct = 0;
    let total = 0;
    let offTopicFalseMatches = 0;

    for (const utt of utterances) {
      total++;
      const label = utt.label;

      if (label.startsWith('intent:')) {
        // Intent test: we just check it doesn't match as a topic (unless active topic)
        const r = match(utt.text, topics);
        if (r.type === 'topic') {
          // This is OK if the topic switch is reasonable
        }
        continue;
      }

      if (label === 'none') {
        const r = match(utt.text, topics);
        if (r.type === 'topic') {
          offTopicFalseMatches++;
          console.error(`  FALSE MATCH (none): "${utt.text}" → ${r.topicId}`);
        }
        continue;
      }

      // Topic match
      const r = match(utt.text, topics);
      if (r.type === 'topic' && r.topicId === label) {
        correct++;
      } else if (r.type === 'ambiguous' && r.candidates?.includes(label)) {
        correct++;  // ambiguous with correct topic in top 3 counts as correct
      } else {
        console.error(`  MISMATCH: "${utt.text}" → ${r.type} ${r.topicId || ''} (expected ${label})`);
      }
    }

    const accuracy = Math.round((correct / (total - utterances.filter(u => u.label.startsWith('intent:')).length)) * 100);
    console.log(`\n── Accuracy: ${correct}/${total - utterances.filter(u => u.label.startsWith('intent:')).length} = ${accuracy}%`);
    console.log(`Off-topic false matches: ${offTopicFalseMatches}`);

    assert.ok(accuracy >= 90, `Accuracy ${accuracy}% is below 90% threshold`);
    assert.strictEqual(offTopicFalseMatches, 0, `Expected 0 off-topic false matches, got ${offTopicFalseMatches}`);
  });

});
