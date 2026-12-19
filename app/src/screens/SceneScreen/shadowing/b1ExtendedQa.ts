export const B1_CONNECTOR_CHIPS = ['because', 'so', 'although', 'also'] as const;

export const B1_SHORT_FEEDBACK_FA =
  'عالی شروع کردی! در سطح B1 به بالا، جواب را در ۲ جمله بگو و با کلماتی مثل because یا so دلیلش را هم اضافه کن.';

export const B1_SHORT_FEEDBACK_EN =
  'Good start! At B1+, answer in 2 sentences and add a reason (e.g., with because or so).';

const B1_PLUS_LEVELS = new Set([
  'intermediate',
  'advanced',
  'proficient',
  'b1',
  'b2',
  'c1',
  'c2',
]);

const B1_CONNECTOR_RE =
  /\b(because|so|since|although|even though|though|however|but|also|besides|actually|for example|that'?s why|which|while|therefore|plus|and then)\b/i;

export function isB1PlusLevel(level?: string): boolean {
  if (!level) return false;
  return B1_PLUS_LEVELS.has(level.trim().toLowerCase());
}

export function hasExtendedB1Response(transcript: string): boolean {
  const clean = transcript.replace(/\s+/g, ' ').trim();
  if (!clean) return false;

  const words = clean.split(' ').filter(Boolean);
  const wordCount = words.length;
  const sentences = clean
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
  const sentenceCount = sentences.length;
  const hasConnector = B1_CONNECTOR_RE.test(clean);

  return (sentenceCount >= 2 && wordCount >= 8) || (hasConnector && wordCount >= 9) || wordCount >= 14;
}

