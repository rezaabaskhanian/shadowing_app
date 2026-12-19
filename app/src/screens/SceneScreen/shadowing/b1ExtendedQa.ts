export type SpeakingTier = 'basic' | 'b1' | 'b2' | 'c1';

const B1_CHIPS = ['because', 'so', 'although', 'also'] as const;
const B2_CHIPS = ['on the other hand', 'even though', 'as a result', 'instead of'] as const;
const C1_CHIPS = ['having said that', 'from my perspective', 'not only... but also', 'ultimately'] as const;

export const B1_CONNECTOR_CHIPS = B1_CHIPS;

export const B1_SHORT_FEEDBACK_FA =
  'عالی شروع کردی! در سطح B1 به بالا، جواب را در ۲ جمله بگو و با کلماتی مثل because یا so دلیلش را هم اضافه کن.';
export const B1_SHORT_FEEDBACK_EN =
  'Good start! At B1+, answer in 2 sentences and add a reason (e.g., with because or so).';

const B1_CONNECTOR_RE =
  /\b(because|so|since|although|even though|though|however|but|also|besides|actually|for example|that'?s why|which|while|therefore|plus|and then)\b/i;

const B2_C1_CONNECTOR_RE =
  /\b(because|so|since|although|even though|though|however|but|also|besides|actually|for example|that'?s why|which|while|therefore|on the other hand|as a result|instead of|having said that|from my perspective|not only|ultimately|meanwhile|nevertheless|furthermore|in contrast|whereas|despite|consequently|personally|to be honest)\b/i;

export function getSpeakingTier(level?: string): SpeakingTier {
  const norm = (level || '').trim().toLowerCase();
  if (norm === 'intermediate' || norm === 'b1') return 'b1';
  if (norm === 'advanced' || norm === 'b2') return 'b2';
  if (norm === 'proficient' || norm === 'c1' || norm === 'c2') return 'c1';
  return 'basic';
}

export function isB1PlusTier(tier: SpeakingTier): boolean {
  return tier === 'b1' || tier === 'b2' || tier === 'c1';
}

export function isB2PlusTier(tier: SpeakingTier): boolean {
  return tier === 'b2' || tier === 'c1';
}

export function isB1PlusLevel(level?: string): boolean {
  return isB1PlusTier(getSpeakingTier(level));
}

export function getTierConnectorChips(tier: SpeakingTier): readonly string[] {
  if (tier === 'c1') return C1_CHIPS;
  if (tier === 'b2') return B2_CHIPS;
  if (tier === 'b1') return B1_CHIPS;
  return [];
}

export function getTierCueTitle(tier: SpeakingTier, rtl: boolean): string {
  if (tier === 'c1') {
    return rtl ? 'استدلال ساختاریافته و لحن دقیق (C1)' : 'Structured reasoning & nuance (C1)';
  }
  if (tier === 'b2') {
    return rtl ? 'مقایسه یا دو دیدگاه (سطح B2)' : 'Compare two sides or trade-offs (B2)';
  }
  return rtl ? 'پاسخ در ۲ جمله + دلیل' : 'Answer in 2 sentences + reason';
}

export function getTierShortFeedback(tier: SpeakingTier, rtl: boolean): string {
  if (tier === 'c1') {
    return rtl
      ? 'شروع خوبی بود! در سطح C1، نظرت را در ۲ جمله با استدلال دقیق و کلماتی مثل having said that یا ultimately بسط بده.'
      : 'Good start! At C1, develop your answer in 2+ nuanced sentences (e.g., having said that, ultimately).';
  }
  if (tier === 'b2') {
    return rtl
      ? 'شروع خوبی بود! در سطح B2، دو دیدگاه یا دلیل را با کلماتی مثل on the other hand یا even though در ۲ جمله بگو.'
      : 'Good start! At B2, compare two sides or trade-offs in 2 sentences (e.g., on the other hand, even though).';
  }
  return rtl ? B1_SHORT_FEEDBACK_FA : B1_SHORT_FEEDBACK_EN;
}

export function hasExtendedTierResponse(transcript: string, tier: SpeakingTier): boolean {
  if (tier === 'basic') return true;
  const clean = transcript.replace(/\s+/g, ' ').trim();
  if (!clean) return false;

  const wordCount = clean.split(' ').filter(Boolean).length;
  const sentenceCount = clean
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1).length;

  if (tier === 'b1') {
    return (sentenceCount >= 2 && wordCount >= 8) || (B1_CONNECTOR_RE.test(clean) && wordCount >= 9) || wordCount >= 14;
  }
  return (sentenceCount >= 2 && wordCount >= 11) || (B2_C1_CONNECTOR_RE.test(clean) && wordCount >= 12) || wordCount >= 18;
}

export function hasExtendedB1Response(transcript: string): boolean {
  return hasExtendedTierResponse(transcript, 'b1');
}
