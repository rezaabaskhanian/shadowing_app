import type { DialogueItem } from '../../../data/scenarios';

export interface SentenceQuestion {
  /** سوال طبیعی انگلیسی که جوابش همان جمله هدف است. */
  questionEn: string;
  /** ترجمه/معادل طبیعی فارسیِ خودِ سوال (مثلاً «شما چه چیزی سفارش دادید؟»). */
  questionFa: string;
  /** راهنمای اختیاری (معنی فارسیِ جواب) در صورتی که کاربر دکمه راهنما/ترجمه بالا را بزند. */
  answerHintFa?: string;
  /** متنی که با TTS خوانده می‌شود. */
  speechTextEn: string;
}

const FOOD_DRINK_RE =
  /\b(coffee|tea|latte|espresso|cappuccino|americano|water|juice|milk|drink|food|meal|breakfast|lunch|dinner|salad|sandwich|burger|pizza|pasta|soup|chicken|steak|fish|rice|cake|dessert|order)\b/i;

/**
 * ساخت سوال طبیعی مکالمه‌ای برای هر جمله منتخب به‌طوری که پاسخ طبیعی کاربر همان جمله باشد.
 * مثال: برای "I'd like coffee, please." -> "What would you like to order?" / "شما چه چیزی سفارش می‌دهید؟"
 */
export function buildSentenceQuestion(
  target: DialogueItem,
  allSceneItems: DialogueItem[],
  sceneTitle?: string
): SentenceQuestion {
  const text = (target.dialogue || '').trim();
  const hintFa = (target.translation || '').trim() || undefined;
  const isTargetQuestion = text.endsWith('?');

  // ۱. اگر در خودِ دیالوگ صحنه، خط قبلی از گوینده‌ی مقابل یک سوال مستقیم بوده، همان بهترین سوال واقعی است
  const idxInScene = allSceneItems.findIndex(
    (it) =>
      (target.dialogueId && it.dialogueId === target.dialogueId) ||
      (it.hotspotId === target.hotspotId && it.dialogue === target.dialogue)
  );
  const prevItem =
    idxInScene > 0 && allSceneItems[idxInScene - 1].hotspotId === target.hotspotId
      ? allSceneItems[idxInScene - 1]
      : undefined;

  if (
    prevItem?.dialogue &&
    (!prevItem.speaker || prevItem.speaker !== target.speaker) &&
    prevItem.dialogue.trim().endsWith('?') &&
    !isTargetQuestion
  ) {
    const qEn = prevItem.dialogue.trim();
    return {
      questionEn: qEn,
      questionFa: (prevItem.translation || '').trim() || 'در پاسخ چه می‌گویید؟',
      answerHintFa: hintFa,
      speechTextEn: qEn,
    };
  }

  // ۲. الگوهای طبیعی سفارش، درخواست، پرداخت، آدرس، قیمت، رزرو و وضعیت
  const make = (questionEn: string, questionFa: string): SentenceQuestion => ({
    questionEn,
    questionFa,
    answerHintFa: hintFa,
    speechTextEn: questionEn,
  });

  if (/\b(menu)\b/i.test(text) && /\b(can|could|may|see|have|get|bring)\b/i.test(text)) {
    return make('You just sat at the table. What do you ask the waiter?', 'تازه سر میز نشستی و منو می‌خواهی؛ چه می‌پرسی؟');
  }
  if (/\b(bill|check|receipt)\b/i.test(text) && /\b(can|could|may|have|get|bring)\b/i.test(text)) {
    return make('You finished your meal. What do you ask the waiter?', 'غذایت تمام شده و صورت‌حساب می‌خواهی؛ چه می‌گویی؟');
  }
  if (/\b(pay|paying|card|cash|credit)\b/i.test(text)) {
    return isTargetQuestion
      ? make('You want to pay with your card. What do you ask?', 'می‌خواهی با کارت پرداخت کنی؛ چه سوالی می‌پرسی؟')
      : make('How would you like to pay?', 'چطور می‌خواهید پرداخت کنید؟');
  }
  if (/^(i'd like|i would like|i'll have|i will have|i'll take|can i get|could i get|can i have|could i have|may i have|i want)\b/i.test(text)) {
    if (FOOD_DRINK_RE.test(text)) {
      return make('What would you like to order?', 'شما چه چیزی سفارش می‌دهید؟');
    }
    if (/\b(table|seat)\b/i.test(text)) {
      return make('Welcome! How many people, or what table would you like?', 'خوش آمدید! چه میزی می‌خواهید؟');
    }
    if (/\b(ticket|room)\b/i.test(text)) {
      return make('How can I help you at the counter?', 'چه بلیط یا اتاقی می‌خواهید بگیرید؟');
    }
    return make('What would you like?', 'شما چه چیزی می‌خواهید؟');
  }
  if (/^(how much|what('s| is) the price)/i.test(text)) {
    return make('You want to know the price. What do you ask?', 'می‌خواهی قیمت را بپرسی؛ چه می‌گویی؟');
  }
  if (/^(where is|where are|where's|how do i get to|excuse me.*where)\b/i.test(text)) {
    return make('You are looking for that place. How do you ask for directions?', 'دنبال آن مکان می‌گردی؛ چطور آدرسش را می‌پرسی؟');
  }
  if (/^(what time|when does|when is)\b/i.test(text)) {
    return make('You need to check the time. What question do you ask?', 'می‌خواهی ساعت یا زمانش را بدانی؛ چه می‌پرسی؟');
  }
  if (/\b(reservation|booked|appointment)\b/i.test(text) && !isTargetQuestion) {
    return make('Welcome! Do you have a reservation?', 'خوش آمدید! آیا از قبل رزرو دارید؟');
  }
  if (/\b(nights?|days?|weeks?)\b/i.test(text) && /\b(stay|staying|for)\b/i.test(text) && !isTargetQuestion) {
    return make('How long will you be staying?', 'چه مدت اقامت خواهید داشت؟');
  }
  if (/\b(problem|broken|working|lost|hurt|pain|sick|headache|help)\b/i.test(text) && !isTargetQuestion) {
    return make('What seems to be the problem?', 'مشکل چیست؟ چطور می‌توانم کمکتان کنم؟');
  }
  if (/^(i'm looking for|i am looking for|i need)\b/i.test(text)) {
    return make('How can I help you today?', 'امروز چطور می‌توانم کمکتان کنم؟ چه چیزی لازم دارید؟');
  }

  // ۳. اگر خط قبلی از گوینده دیگر وجود دارد (جمله‌ی خبری)، آن را داخل یک سوال واقعی بگذار
  if (prevItem?.dialogue && (!prevItem.speaker || prevItem.speaker !== target.speaker)) {
    const pEn = prevItem.dialogue.trim();
    const pFa = (prevItem.translation || '').trim() || pEn;
    const qEn = `Your partner says: "${pEn}". How do you reply?`;
    return {
      questionEn: qEn,
      questionFa: `طرف مقابل می‌گوید: «${pFa}» — در جواب چه می‌گویی؟`,
      answerHintFa: hintFa,
      speechTextEn: qEn,
    };
  }

  // ۴. حالت عمومی بر اساس موضوع صحنه
  const topic = (sceneTitle || '').trim();
  return isTargetQuestion
    ? make(
        topic ? `In "${topic}", what question do you ask here?` : 'What question do you ask in this situation?',
        hintFa ? `در این موقعیت چطور می‌پرسی: «${hintFa}»؟` : 'در این موقعیت چه سوالی می‌پرسی؟'
      )
    : make(
        topic ? `In "${topic}", what do you say here?` : 'What do you say in this situation?',
        hintFa ? `در این موقعیت چطور می‌گویی: «${hintFa}»؟` : 'در این موقعیت چه جمله‌ای می‌گویی؟'
      );
}
