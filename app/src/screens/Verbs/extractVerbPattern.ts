const PARTICLES = new Set([
  'up', 'down', 'out', 'in', 'on', 'off', 'over', 'back', 'away',
  'into', 'through', 'along', 'after', 'for', 'about', 'with',
  'from', 'to', 'at', 'of', 'by', 'around', 'apart', 'aside',
]);

const STOP_END = new Set([
  'a', 'an', 'the', 'my', 'your', 'his', 'her', 'our', 'their',
  'this', 'that', 'these', 'those', 'and', 'or', 'but', 'if',
  'so', 'very', 'really', 'just', 'too', 'also', 'is', 'am', 'are',
]);

const COMMON_COLLOCATIONS: Array<[RegExp, string]> = [
  [/\bget\s+ready\b/i, 'get + ready'],
  [/\bget\s+back\b/i, 'get back (+ to)'],
  [/\bget\s+up\b/i, 'get up'],
  [/\bget\s+on\b/i, 'get on (+ noun)'],
  [/\bget\s+off\b/i, 'get off (+ noun)'],
  [/\bget\s+in\b/i, 'get in (+ place)'],
  [/\bget\s+out\b/i, 'get out (+ of)'],
  [/\bget\s+to\b/i, 'get to + [place / verb]'],
  [/\bget\s+used\s+to\b/i, 'get used to + [noun / -ing]'],
  [/\btake\s+care\s+of\b/i, 'take care of + [noun]'],
  [/\btake\s+time\b/i, 'take time (+ to verb)'],
  [/\btake\s+place\b/i, 'take place'],
  [/\btake\s+off\b/i, 'take off'],
  [/\btake\s+on\b/i, 'take on + [noun]'],
  [/\bmake\s+sure\b/i, 'make sure (+ clause)'],
  [/\bmake\s+sense\b/i, 'make sense'],
  [/\bmake\s+up\b/i, 'make up (+ noun)'],
  [/\blook\s+for\b/i, 'look for + [noun]'],
  [/\blook\s+after\b/i, 'look after + [noun]'],
  [/\blook\s+forward\s+to\b/i, 'look forward to + [-ing]'],
  [/\bput\s+off\b/i, 'put off + [noun / -ing]'],
  [/\bput\s+on\b/i, 'put on + [noun]'],
  [/\b(?:run|ran)\s+out\s+of\b/i, 'run out of + [noun]'],
  [/\brun\s+into\b/i, 'run into + [person]'],
  [/\bgive\s+up\b/i, 'give up (+ -ing)'],
  [/\bcome\s+up\s+with\b/i, 'come up with + [idea]'],
  [/\bcome\s+across\b/i, 'come across + [noun]'],
  [/\bfind\s+out\b/i, 'find out (+ clause)'],
];

/**
 * Extracts a concise Speak-style usage pattern (e.g. "get to + [place]")
 * from a real lesson sentence without needing backend schema changes.
 */
export function extractVerbPattern(lemma: string, sentence: string, form?: string): string {
  if (!sentence) return '';
  for (const [regex, pattern] of COMMON_COLLOCATIONS) {
    if (regex.test(sentence)) return pattern;
  }

  const target = (form || lemma).trim();
  if (!target) return '';
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = sentence.match(new RegExp(`\\b${escaped}\\b\\s+(.+)`, 'i'));
  if (!match?.[1]) return `${lemma} + [...]`;

  const tokens = match[1]
    .replace(/[.!?,;:"'()]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) return `${lemma} + [...]`;
  const first = tokens[0].toLowerCase();
  const second = tokens[1]?.toLowerCase();

  if (PARTICLES.has(first)) {
    if (second && PARTICLES.has(second)) return `${lemma} ${first} ${second} + [...]`;
    return `${lemma} ${first} + [...]`;
  }

  if (STOP_END.has(first) && second) {
    return `${lemma} + ${first} ${second}`;
  }

  return `${lemma} + [${first.length > 2 ? 'noun / adj' : '...'}]`;
}
