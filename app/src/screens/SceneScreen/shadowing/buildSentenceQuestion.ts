import type { DialogueItem } from '../../../data/scenarios';

export interface SentenceQuestion {
  /** گوینده‌ی خط قبلی صحنه (در صورت وجود مکالمه دوطرفه). */
  partnerSpeaker?: string;
  /** جمله‌ای که طرف مقابل درست قبل از این جمله در صحنه گفته است. */
  partnerText?: string;
  /** سوال انگلیسی موقعیتی که کاربر باید به آن پاسخ بدهد. */
  questionEn: string;
  /** راهنمای واضح منظور به فارسی تا کاربر بداند جوابِ موردانتظار حول چه مفهومی است. */
  promptFa: string;
  /** متنی که هنگام نمایش سوال با TTS خوانده می‌شود. */
  speechTextEn: string;
}

/**
 * ساخت سوال هدفمند برای هر جمله منتخب به‌طوری که جوابِ طبیعی آن همان جمله باشد.
 */
export function buildSentenceQuestion(
  target: DialogueItem,
  allSceneItems: DialogueItem[],
  sceneTitle?: string,
  rtl = true
): SentenceQuestion {
  const text = (target.dialogue || '').trim();
  const translation = (target.translation || '').trim();
  const topic = (sceneTitle || '').trim() || 'this situation';
  const isQuestion = text.endsWith('?');

  // پیدا کردن خط بلافاصله قبلی در همان هات‌اسپات/صحنه برای ساخت زمینه واقعی مکالمه
  const idxInScene = allSceneItems.findIndex(
    (it) =>
      (target.dialogueId && it.dialogueId === target.dialogueId) ||
      (it.hotspotId === target.hotspotId && it.dialogue === target.dialogue)
  );
  const prevItem =
    idxInScene > 0 && allSceneItems[idxInScene - 1].hotspotId === target.hotspotId
      ? allSceneItems[idxInScene - 1]
      : undefined;
  const hasPartnerTurn =
    !!prevItem?.dialogue &&
    (!prevItem.speaker || prevItem.speaker !== target.speaker);

  if (hasPartnerTurn && prevItem) {
    const partnerName = prevItem.speaker || 'Partner';
    const partnerText = prevItem.dialogue.trim();
    const questionEn = isQuestion
      ? `How do you ask your follow-up question to ${partnerName}?`
      : `How do you respond to ${partnerName} in English?`;
    const promptFa = translation
      ? rtl
        ? `در پاسخ، این منظور را به انگلیسی بگو:\n«${translation}»`
        : `Respond with this meaning: "${translation}"`
      : rtl
      ? `پاسخ مناسب به ${partnerName} را به انگلیسی بگو.`
      : `Say your response to ${partnerName} in English.`;

    return {
      partnerSpeaker: partnerName,
      partnerText,
      questionEn,
      promptFa,
      speechTextEn: partnerText,
    };
  }

  let questionEn = `In "${topic}", how do you say this in English?`;
  if (isQuestion) {
    if (/^(can|could|may|would)\b/i.test(text)) {
      questionEn = `In "${topic}", what polite request or question do you ask?`;
    } else if (/^(how much|how many|what.*price)/i.test(text)) {
      questionEn = `You want to check the price or amount. What do you ask?`;
    } else if (/^where\b/i.test(text)) {
      questionEn = `You are looking for a place or direction. What do you ask?`;
    } else {
      questionEn = `In "${topic}", how do you ask this question in English?`;
    }
  } else if (/^(i'd like|i would like|i want|i'll have|i need)\b/i.test(text)) {
    questionEn = `How do you politely state what you want or order in English?`;
  } else if (/^(thank|thanks)/i.test(text)) {
    questionEn = `How do you thank the other person naturally in English?`;
  } else if (/^(sorry|excuse me|pardon)/i.test(text)) {
    questionEn = `How do you politely get attention or apologize in English?`;
  }

  const promptFa = translation
    ? isQuestion
      ? rtl
        ? `این سوال را به انگلیسی بپرس:\n«${translation}»`
        : `Ask this in English: "${translation}"`
      : rtl
      ? `این منظور را به انگلیسی بگو:\n«${translation}»`
      : `Express this meaning in English: "${translation}"`
    : rtl
    ? 'جمله مناسب این موقعیت را به انگلیسی بگو.'
    : 'Say the appropriate English sentence for this situation.';

  return {
    questionEn,
    promptFa,
    speechTextEn: questionEn,
  };
}

