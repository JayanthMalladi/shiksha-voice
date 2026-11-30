const PROBLEMS = {
  first: { children: 6, share: 4, total: 24 },
  transfer: { children: 7, share: 5, total: 35 },
};

const NUMBERS = new Map(Object.entries({
  एक: 1, दो: 2, तीन: 3, चार: 4, पाँच: 5, पांच: 5, पाच: 5, छह: 6, छः: 6,
  छे: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, चौबीस: 24, पैंतीस: 35, पैतीस: 35,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, cheh: 6,
  chhe: 6, chhah: 6, chha: 6, saat: 7, aath: 8, nau: 9, das: 10, chaubis: 24, paintis: 35,
}));

const WORDS = new Map(Object.entries({
  बच्चे: 'child', बच्चों: 'child', बच्चो: 'child', बच्चा: 'child', बच्चोंको: 'child to',
  bachche: 'child', bacche: 'child', bachchon: 'child', bacho: 'child',
  child: 'child', children: 'child', kid: 'child', kids: 'child',
  ढेर: 'group', ढेरों: 'group', समूह: 'group', ग्रुप: 'group', कटोरी: 'group',
  कटोरियाँ: 'group', कटोरियां: 'group', dher: 'group', groups: 'group',
  टॉफी: 'item', टॉफ़ी: 'item', टॉफियाँ: 'item', टॉफियां: 'item', टॉफियों: 'item',
  टॉफ़ियाँ: 'item', टॉफ़ियां: 'item', टॉफ़ियों: 'item', टाफियां: 'item',
  toffee: 'item', toffees: 'item', candy: 'item', candies: 'item',
  हर: 'each', प्रत्येक: 'each', har: 'each', every: 'each',
  को: 'to', ko: 'to', में: 'in', mein: 'in', me: 'in',
  के: 'of', का: 'of', की: 'of', ke: 'of', gets: 'get', got: 'get',
  नहीं: 'not', नही: 'not', ना: 'not', nahi: 'not', nahin: 'not', nhi: 'not',
  रुको: 'wait', अरे: 'wait', ruko: 'wait', सॉरी: 'sorry',
}));

function normalize(text) {
  return String(text ?? '').normalize('NFC').toLowerCase()
    .replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - '०'.charCodeAt(0)))
    .replace(/\b(?:twenty four|thirty five)\b/g, phrase => phrase === 'twenty four' ? '24' : '35')
    .replace(/[×✕*]/g, ' x ')
    .replace(/[^\p{L}\p{M}\p{N}=]+/gu, ' ')
    .trim().split(/\s+/)
    .map(word => NUMBERS.get(word) ?? WORDS.get(word) ?? word)
    .join(' ');
}

const verdict = (kind, answer = null) => ({ kind, answer });

function perChildAnswers(text) {
  const before = text.matchAll(/\beach child (?:to |get )?(\d+)\b/g);
  const after = text.matchAll(/\b(\d+)(?: item)? (?:for each child|each|per child)\b/g);
  return [...new Set([...before, ...after].map(match => Number(match[1])))];
}

function groupPairs(text) {
  const forward = text.matchAll(/\b(\d+) group (?:in|of) (\d+)\b/g);
  const reverse = text.matchAll(/\b(\d+)(?: \1| item(?: \1)?)? of (\d+) group\b/g);
  const assignments = text.matchAll(/\b(\d+) child (?:to|in|get) (\d+)\b/g);
  return [
    ...[...forward, ...assignments].map(([, count, size]) => [Number(count), Number(size)]),
    ...[...reverse].map(([, size, count]) => [Number(count), Number(size)]),
  ];
}

export function classifyDivision(text, phase) {
  const problem = Object.hasOwn(PROBLEMS, phase) ? PROBLEMS[phase] : null;
  const normalized = normalize(text);
  if (!problem || !normalized || /\b(?:no|not|never|actually|wait|sorry|correction|i mean)\b/.test(normalized)) {
    return verdict('clarify');
  }

  const answers = perChildAnswers(normalized);
  if (answers.length > 1) return verdict('clarify');
  const [answer] = answers;
  const pairs = groupPairs(normalized);
  if (pairs.some(([count, size]) => count !== pairs[0][0] || size !== pairs[0][1])) {
    return verdict('clarify');
  }

  const [count, size] = pairs[0] ?? [];
  if (phase === 'first' && count === problem.share && size === problem.children) {
    return answer === size ? verdict('swapped', answer) : verdict('clarify');
  }
  if (size !== undefined && answer !== undefined && answer !== size) return verdict('clarify');
  if (count === problem.children && size === problem.share) return verdict('correct', size);

  const equation = normalized.match(/\b(\d+)\s*x\s*(\d+)(?:\s*=\s*(\d+))?\b/);
  if (equation && answer !== undefined && count === undefined) {
    const [, left, right, total] = equation;
    const factors = [Number(left), Number(right)];
    if (answer === problem.share && factors.includes(problem.children) && factors.includes(problem.share) &&
        (total === undefined || Number(total) === problem.total)) return verdict('correct', answer);
  }

  const childCount = normalized.match(/\b(\d+) child\b/);
  if (count === undefined && Number(childCount?.[1]) === problem.children && answer === problem.share) {
    return verdict('correct', answer);
  }
  return count === undefined ? verdict('clarify') : verdict('incorrect', answer ?? size);
}
