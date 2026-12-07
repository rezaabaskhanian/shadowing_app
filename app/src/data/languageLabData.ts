import { expandScenarioToDialogueItems, type Scenario } from './scenarios';

export type LabLevel = 'starter' | 'beginner' | 'intermediate' | 'advanced';

export interface PyramidStep {
  /** Full text spoken and shown at this step */
  text: string;
  /** Newly added part to highlight (if prefix/suffix matches `text`) */
  addedText: string;
}

export interface LabSentence {
  id: string;
  translationFa: string;
  tipFa: string;
  steps: PyramidStep[];
}

export interface LabPack {
  id: string;
  emoji: string;
  level: LabLevel;
  titleEn: string;
  titleFa: string;
  subtitleFa: string;
  sentences: LabSentence[];
}

function makeLabSentence(id: string, en: string, translationFa: string, tipFa: string): LabSentence {
  const words = en.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) {
    return { id, translationFa, tipFa, steps: [{ text: en.trim(), addedText: en.trim() }] };
  }
  const cutPoints: number[] =
    words.length <= 4
      ? [Math.ceil(words.length / 2), words.length]
      : words.length <= 7
      ? [2, Math.ceil(words.length * 0.65), words.length]
      : [
          Math.max(2, Math.ceil(words.length * 0.28)),
          Math.ceil(words.length * 0.52),
          Math.ceil(words.length * 0.76),
          words.length,
        ];
  const uniqueCuts = Array.from(new Set(cutPoints.filter((n) => n > 0 && n <= words.length)));
  if (uniqueCuts[uniqueCuts.length - 1] !== words.length) uniqueCuts.push(words.length);
  let prev = 0;
  const steps = uniqueCuts.map((cut) => {
    const chunkText = words.slice(0, cut).join(' ');
    const addedText = words.slice(prev, cut).join(' ');
    prev = cut;
    return { text: chunkText, addedText };
  });
  return { id, translationFa, tipFa, steps };
}

export const LAB_PACKS: LabPack[] = [
  {
    id: 'airplane_flight',
    emoji: '✈️',
    level: 'beginner',
    titleEn: 'Airplane & In-Flight (Complete)',
    titleFa: 'هواپیما و داخل پرواز (۱۰ موقعیت کامل)',
    subtitleFa: 'تمام سوالات و درخواست‌های واقعی از گیت سوارشدن تا تحویل بار',
    sentences: [
      makeLabSentence(
        'air_1',
        'Excuse me, could I have a window seat if one is available?',
        'ببخشید، اگر صندلی کنار پنجره خالی هست ممکنه به من بدهید؟',
        '«if one is available» یک عبارت طلایی و مودبانه برای هر درخواست در سفر است.'
      ),
      makeLabSentence(
        'air_2',
        'Where should I drop off my checked luggage before security?',
        'چمدان تحویلی‌ام را قبل از بازرسی امنیتی کجا باید تحویل بدهم؟',
        '«drop off» برای تحویل دادن بار و «checked luggage» برای چمدان داخل بار هواپیماست.'
      ),
      makeLabSentence(
        'air_3',
        'Excuse me, is there any space left in this overhead bin?',
        'ببخشید، توی این محفظه بالای سر هنوز جا هست؟',
        '«overhead bin» یعنی کمد بالای سر داخل کابین هواپیما.'
      ),
      makeLabSentence(
        'air_4',
        'Could you please help me switch seats so we can sit together?',
        'ممکنه لطفاً کمک کنید صندلی‌مان را عوض کنیم تا کنار هم بنشینیم؟',
        '«switch seats» یعنی جابه‌جا کردن صندلی؛ بسیار محترمانه با «Could you please».'
      ),
      makeLabSentence(
        'air_5',
        'Could I have a cup of water and some apple juice, please?',
        'لطفاً یک لیوان آب و کمی آب سیب می‌دهید؟',
        'در هواپیما همیشه با «Could I have... please?» سفارش بدهید.'
      ),
      makeLabSentence(
        'air_6',
        'I am feeling a bit cold; could you bring me a blanket?',
        'کمی سردم شده؛ ممکنه یک پتو برایم بیاورید؟',
        '«a bit cold» لحن نرم و طبیعی‌تری نسبت به «I am cold» دارد.'
      ),
      makeLabSentence(
        'air_7',
        'My screen is not working properly; could you restart it for me?',
        'صفحه‌نمایش من درست کار نمی‌کند؛ می‌توانید برایم ریستارتش کنید؟',
        '«working properly» یعنی درست و بی‌نقص کار کردن.'
      ),
      makeLabSentence(
        'air_8',
        'Could you give me a pen to fill out the customs declaration form?',
        'می‌توانید یک خودکار بدهید تا فرم اظهارنامه گمرکی را پر کنم؟',
        '«fill out» یعنی پر کردن فرم؛ با «customs form» همیشه می‌آید.'
      ),
      makeLabSentence(
        'air_9',
        'I have a tight connection; which gate does my next flight leave from?',
        'زمان ترانزیتم خیلی کم است؛ پرواز بعدی‌ام از کدام گیت می‌پرد؟',
        '«tight connection» یعنی فاصله کم بین دو پرواز.'
      ),
      makeLabSentence(
        'air_10',
        'My suitcase did not arrive on the belt; where is the lost baggage desk?',
        'چمدانم روی نوار نقاله نیامد؛ میز پیگیری بار گم‌شده کجاست؟',
        '«did not arrive on the belt» جمله دقیق هنگام تاخیر یا گم‌شدن بار است.'
      ),
    ],
  },
  {
    id: 'cafe_basics',
    emoji: '☕',
    level: 'starter',
    titleEn: 'Café & Restaurant (Complete)',
    titleFa: 'کافه و رستوران (۱۰ موقعیت کامل)',
    subtitleFa: 'از رزرو میز و سفارش قهوه تا تغییر غذا و تقسیم صورت‌حساب',
    sentences: [
      {
        id: 'cafe_1',
        translationFa: 'ببخشید، می‌توانم یک لاته یخی بزرگ با شیر جو دوسر داشته باشم؟',
        tipFa: 'در «Can I get a» کلمات خیلی نرم به هم وصل می‌شوند: کَن‌آی‌گِت‌اَ.',
        steps: [
          { text: 'an iced latte', addedText: 'an iced latte' },
          { text: 'a large iced latte', addedText: 'large' },
          { text: 'a large iced latte with oat milk', addedText: 'with oat milk' },
          { text: 'Excuse me, can I get a large iced latte with oat milk?', addedText: 'Excuse me, can I get' },
        ],
      },
      {
        id: 'cafe_2',
        translationFa: 'آیا اینجا وای‌فای رایگان و پریز برق نزدیک پنجره دارید؟',
        tipFa: 'عبارت «by the window» را یک‌تکه و سریع پشت «power outlet» بگویید.',
        steps: [
          { text: 'free Wi-Fi', addedText: 'free Wi-Fi' },
          { text: 'free Wi-Fi and a power outlet', addedText: 'and a power outlet' },
          { text: 'Do you have free Wi-Fi and a power outlet', addedText: 'Do you have' },
          { text: 'Do you have free Wi-Fi and a power outlet by the window?', addedText: 'by the window?' },
        ],
      },
      {
        id: 'cafe_3',
        translationFa: 'اشکالی ندارد اگر این کیک را برای بردن بسته‌بندی کنید؟',
        tipFa: '«to go» در پایان جمله با لحن بالا تمام می‌شود چون سؤال مؤدبانه است.',
        steps: [
          { text: 'to go', addedText: 'to go' },
          { text: 'this cake to go', addedText: 'this cake' },
          { text: 'pack this cake to go', addedText: 'pack' },
          { text: 'Would you mind packing this cake to go, please?', addedText: 'Would you mind' },
        ],
      },
      {
        id: 'cafe_4',
        translationFa: 'من و دوستم می‌خواهیم صورت‌حساب را جداگانه پرداخت کنیم.',
        tipFa: '«split the bill» یک اصطلاح روزمره بسیار پرکاربرد در کافه و رستوران است.',
        steps: [
          { text: 'the bill', addedText: 'the bill' },
          { text: 'split the bill', addedText: 'split' },
          { text: 'like to split the bill', addedText: 'like to' },
          { text: 'My friend and I would like to split the bill, please.', addedText: 'My friend and I would' },
        ],
      },
      makeLabSentence(
        'cafe_5',
        'Do you have a table for two near the window?',
        'میز دونفره نزدیک پنجره دارید؟',
        '«A table for two» استانداردترین عبارت هنگام ورود به رستوران است.'
      ),
      makeLabSentence(
        'cafe_6',
        'What do you recommend for someone who likes spicy food?',
        'برای کسی که غذای تند دوست دارد چه چیزی پیشنهاد می‌کنید؟',
        '«What do you recommend...» همیشه بهترین جواب گارسون را می‌گیرد.'
      ),
      makeLabSentence(
        'cafe_7',
        'Excuse me, I ordered this medium rare, not well done.',
        'ببخشید، من این را نیم‌پز سفارش داده بودم، نه کاملاً پخته.',
        'در رستوران با لحن آرام و «Excuse me» اشتباه سفارش را اطلاع بدهید.'
      ),
      makeLabSentence(
        'cafe_8',
        'Could we have some extra napkins and a glass of water, please?',
        'ممکنه لطفاً چند تا دستمال اضافه و یک لیوان آب بیاورید؟',
        '«extra napkins» یعنی دستمال اضافه.'
      ),
      makeLabSentence(
        'cafe_9',
        'I am allergic to peanuts, so does this sauce contain any nuts?',
        'من به بادام‌زمینی حساسیت دارم؛ آیا داخل این سس مغزیجات وجود دارد؟',
        '«allergic to» برای بیان حساسیت غذایی در رستوران ضروری است.'
      ),
      makeLabSentence(
        'cafe_10',
        'Could you pack the rest of this in a takeaway box, please?',
        'ممکنه لطفاً بقیه این غذا را در جعبه بیرون‌بر بگذارید؟',
        '«takeaway box» (بریتانیایی) یا «to-go box» (آمریکایی) برای بردن باقی غذاست.'
      ),
    ],
  },
  {
    id: 'hotel_stays',
    emoji: '🏨',
    level: 'beginner',
    titleEn: 'Hotel & Check-in',
    titleFa: 'هتل و اقامت',
    subtitleFa: 'تکرار پله‌ای درخواست‌های پذیرش، اتاق و خروج دیرهنگام',
    sentences: [
      {
        id: 'hotel_1',
        translationFa: 'سلام، من یک اتاق آرام در طبقه بالا به نام خودم رزرو کرده‌ام.',
        tipFa: 'حرف «d» در «I’d» یا «I have a reservation» با کلمه بعدی پیوند می‌خورد.',
        steps: [
          { text: 'a reservation', addedText: 'a reservation' },
          { text: 'have a reservation', addedText: 'have' },
          { text: 'I have a reservation for a quiet room', addedText: 'I ... for a quiet room' },
          { text: 'Hello, I have a reservation for a quiet room on a high floor.', addedText: 'Hello, ... on a high floor.' },
        ],
      },
      {
        id: 'hotel_2',
        translationFa: 'ممکن است دو حوله اضافه و یک بالش دیگر به اتاق ۳۰۴ بفرستید؟',
        tipFa: '«Could you send» شروع بسیار مؤدبانه و طبیعی برای درخواست خدمات اتاق است.',
        steps: [
          { text: 'two extra towels', addedText: 'two extra towels' },
          { text: 'two extra towels and a pillow', addedText: 'and a pillow' },
          { text: 'send two extra towels and a pillow', addedText: 'send' },
          { text: 'Could you send two extra towels and a pillow to room 304?', addedText: 'Could you ... to room 304?' },
        ],
      },
      {
        id: 'hotel_3',
        translationFa: 'امکانش هست تا ساعت دو بعدازظهر خروج دیرهنگام داشته باشم؟',
        tipFa: 'روی «late check-out» کمی مکث کوتاه بگذارید تا منظورتان کاملاً روشن شود.',
        steps: [
          { text: 'late check-out', addedText: 'late check-out' },
          { text: 'a late check-out until two', addedText: 'a ... until two' },
          { text: 'possible to get a late check-out until two', addedText: 'possible to get' },
          { text: 'Would it be possible to get a late check-out until two o’clock?', addedText: 'Would it be ... o’clock?' },
        ],
      },
      {
        id: 'hotel_4',
        translationFa: 'می‌توانم چمدانم را تا پرواز عصر اینجا امانت بگذارم؟',
        tipFa: '«leave my suitcase» یعنی چمدان را موقت امانت گذاشتن.',
        steps: [
          { text: 'my suitcase', addedText: 'my suitcase' },
          { text: 'leave my suitcase here', addedText: 'leave ... here' },
          { text: 'Can I leave my suitcase here', addedText: 'Can I' },
          { text: 'Can I leave my suitcase here until my evening flight?', addedText: 'until my evening flight?' },
        ],
      },
    ],
  },
  {
    id: 'travel_airport',
    emoji: '✈️',
    level: 'beginner',
    titleEn: 'Airport & City Travel',
    titleFa: 'فرودگاه و سفر شهری',
    subtitleFa: 'عادت کردن دهان به جملات کاربردی گیت، تاکسی و آدرس پرسیدن',
    sentences: [
      {
        id: 'travel_1',
        translationFa: 'اگر امکانش هست یک صندلی کنار پنجره برای پرواز رم می‌خواهم.',
        tipFa: '«if possible» را آخر جمله با افت ملایم صدا تلفظ کنید.',
        steps: [
          { text: 'a window seat', addedText: 'a window seat' },
          { text: 'have a window seat', addedText: 'have' },
          { text: 'Could I have a window seat', addedText: 'Could I' },
          { text: 'Could I have a window seat for the Rome flight, if possible?', addedText: 'for the Rome flight, if possible?' },
        ],
      },
      {
        id: 'travel_2',
        translationFa: 'ببخشید، نزدیک‌ترین ایستگاه مترو از اینجا چقدر پیاده‌روی دارد؟',
        tipFa: '«How far is...» بهترین ساختار برای پرسیدن فاصله در شهر است.',
        steps: [
          { text: 'the nearest metro station', addedText: 'the nearest metro station' },
          { text: 'is the nearest metro station', addedText: 'is' },
          { text: 'How far is the nearest metro station', addedText: 'How far' },
          { text: 'Excuse me, how far is the nearest metro station from here?', addedText: 'Excuse me, ... from here?' },
        ],
      },
      {
        id: 'travel_3',
        translationFa: 'پرواز من تأخیر خورده، پس چه زمانی پرواز بعدی حرکت می‌کند؟',
        tipFa: 'در انگلیسی روزمره به‌جای «delayed» می‌توانید با ریتم بگویید: مای فلایت واز دی‌لِید.',
        steps: [
          { text: 'the next flight', addedText: 'the next flight' },
          { text: 'when does the next flight leave', addedText: 'when does ... leave' },
          { text: 'My flight was delayed, so when does the next flight leave', addedText: 'My flight was delayed, so' },
          { text: 'My flight was delayed, so when does the next flight to Zurich leave?', addedText: 'to Zurich' },
        ],
      },
      {
        id: 'travel_4',
        translationFa: 'آیا این تور قایق‌سواری شامل راهنمای انگلیسی‌زبان هم می‌شود؟',
        tipFa: 'تلفظ «include» را با استرس روی بخش دوم بگویید: این-کلود.',
        steps: [
          { text: 'an English guide', addedText: 'an English guide' },
          { text: 'include an English guide', addedText: 'include' },
          { text: 'Does this boat tour include an English guide', addedText: 'Does this boat tour' },
          { text: 'Does this sunset boat tour include an English guide?', addedText: 'sunset' },
        ],
      },
    ],
  },
  {
    id: 'shopping_clothes',
    emoji: '🛍️',
    level: 'intermediate',
    titleEn: 'Shopping & Stores (Complete)',
    titleFa: 'خرید و فروشگاه (۱۰ موقعیت کامل)',
    subtitleFa: 'سایز، اتاق پرو، تخفیف، پرداخت، تعویض و مرجوعی کالا',
    sentences: [
      {
        id: 'shop_1',
        translationFa: 'آیا این پیراهن کتان را در سایز بزرگ‌تر و رنگ سرمه‌ای هم دارید؟',
        tipFa: '«Do you have this in...» پرکاربردترین الگو برای هر نوع خرید لباس است.',
        steps: [
          { text: 'in a larger size', addedText: 'in a larger size' },
          { text: 'this shirt in a larger size', addedText: 'this shirt' },
          { text: 'Do you have this shirt in a larger size', addedText: 'Do you have' },
          { text: 'Do you have this linen shirt in a larger size and in navy?', addedText: 'linen ... and in navy?' },
        ],
      },
      {
        id: 'shop_2',
        translationFa: 'شانه‌ها خوب اندازه است، اما دور کمر کمی تنگ حس می‌شود.',
        tipFa: 'فعل «feel» در این جمله حس واقعی تن‌خور لباس را طبیعی منتقل می‌کند.',
        steps: [
          { text: 'a little tight', addedText: 'a little tight' },
          { text: 'feels a little tight around the waist', addedText: 'feels ... around the waist' },
          { text: 'but it feels a little tight around the waist', addedText: 'but it' },
          { text: 'The shoulders fit well, but it feels a little tight around the waist.', addedText: 'The shoulders fit well,' },
        ],
      },
      {
        id: 'shop_3',
        translationFa: 'اگر این را به‌عنوان هدیه بخرم، دوستم تا چند روز می‌تواند تعویضش کند؟',
        tipFa: '«as a gift» یعنی به‌عنوان هدیه — سریع و یک‌تکه بیانش کنید.',
        steps: [
          { text: 'exchange it', addedText: 'exchange it' },
          { text: 'have to exchange it', addedText: 'have to' },
          { text: 'How many days does my friend have to exchange it', addedText: 'How many days does my friend' },
          { text: 'If I buy this as a gift, how many days does my friend have to exchange it?', addedText: 'If I buy this as a gift,' },
        ],
      },
      {
        id: 'shop_4',
        translationFa: 'آیا این ژاکت با شست‌وشو آب می‌رود یا باید با آب سرد بشویم؟',
        tipFa: '«shrink» یعنی آب رفتن لباس — با «when washed» ترکیب عالی می‌سازد.',
        steps: [
          { text: 'wash it cold', addedText: 'wash it cold' },
          { text: 'or should I wash it cold', addedText: 'or should I' },
          { text: 'Does it shrink, or should I wash it cold', addedText: 'Does it shrink,' },
          { text: 'Does this jacket shrink when washed, or should I wash it cold?', addedText: 'this jacket ... when washed,' },
        ],
      },
      makeLabSentence(
        'shop_5',
        'Excuse me, where are the fitting rooms? I would like to try this on.',
        'ببخشید، اتاق پرو کجاست؟ می‌خواهم این را بپوشم و امتحان کنم.',
        '«try this on» یعنی پرو کردن لباس.'
      ),
      makeLabSentence(
        'shop_6',
        'No thanks, I am just browsing right now, I will let you know if I need help.',
        'ممنون، فعلاً فقط دارم نگاه می‌کنم؛ اگر کمکی خواستم صدایتان می‌زنم.',
        'وقتی فروشنده می‌آید جلو و فعلاً فقط نگاه می‌کنید، این جمله عالی است.'
      ),
      makeLabSentence(
        'shop_7',
        'Is this item on sale, or is the price tag the final price?',
        'این کالا شامل تخفیف می‌شود یا قیمت روی اتیکت قیمت نهایی است؟',
        '«on sale» یعنی در حراج/تخفیف بودن.'
      ),
      makeLabSentence(
        'shop_8',
        'Could I get a refund on this? It turns out it does not fit me.',
        'میشه پول این را پس بگیرم؟ معلوم شد اندازه‌ام نیست.',
        '«get a refund» یعنی پس گرفتن مبلغ کالا.'
      ),
      makeLabSentence(
        'shop_9',
        'Can I pay by contactless card, and do you offer gift wrapping?',
        'می‌تونم با کارت بی‌تماس پرداخت کنم و بسته‌بندی هدیه هم دارید؟',
        '«gift wrapping» یعنی کادو کردن هدیه.'
      ),
      makeLabSentence(
        'shop_10',
        'Could you check if another branch nearby has this pair in stock?',
        'می‌تونید چک کنید ببینید شعبه نزدیک دیگری این جفت را موجود دارد؟',
        '«in stock» یعنی موجود بودن در انبار فروشگاه.'
      ),
    ],
  },
  {
    id: 'fitness_gym',
    emoji: '🏋️',
    level: 'beginner',
    titleEn: 'Gym, Fitness & Weight Loss',
    titleFa: 'باشگاه، تناسب اندام و کاهش وزن (۱۰ موقعیت کامل)',
    subtitleFa: 'ثبت‌نام باشگاه، مشاوره کاهش وزن، رژیم، دستگاه‌ها و تمرین روزانه',
    sentences: [
      makeLabSentence(
        'gym_1',
        'Hi, I want to sign up for a monthly membership with a free trial day.',
        'سلام، می‌خواهم برای عضویت ماهانه همراه با یک روز تست رایگان ثبت‌نام کنم.',
        '«sign up for» برای ثبت‌نام در باشگاه و کلاس‌ها استفاده می‌شود.'
      ),
      makeLabSentence(
        'gym_2',
        'My main goal is to lose weight steadily and build lean muscle.',
        'هدف اصلی من این است که اصولی وزن کم کنم و عضله خالص بسازم.',
        '«lose weight steadily» یعنی کاهش وزن پیوسته و سالم.'
      ),
      makeLabSentence(
        'gym_3',
        'Could a coach help me build a beginner workout plan for fat loss?',
        'ممکنه یک مربی کمکم کند برنامه تمرینی مبتدی برای چربی‌سوزی بچینم؟',
        '«workout plan» یعنی برنامه تمرین و «fat loss» یعنی چربی‌سوزی.'
      ),
      makeLabSentence(
        'gym_4',
        'How many minutes should I warm up on the treadmill before lifting weights?',
        'قبل از وزنه زدن چند دقیقه باید روی تردمیل گرم کنم؟',
        '«warm up» گرم کردن و «lifting weights» یعنی وزنه زدن.'
      ),
      makeLabSentence(
        'gym_5',
        'Excuse me, are you still using this bench, or can we alternate sets?',
        'ببخشید، هنوز از این نیمکت استفاده می‌کنید یا می‌تونیم نوبتی ست بزنیم؟',
        '«alternate sets» یا «work in» اصطلاح واقعی داخل باشگاه برای نوبتی کار کردن است.'
      ),
      makeLabSentence(
        'gym_6',
        'Could you check my posture on this squat so I do not hurt my lower back?',
        'می‌تونید فرم بدنم را روی این اسکات چک کنید تا کمرم آسیب نبیند؟',
        '«check my posture / form» یعنی اصلاح فرم حرکت ورزشی.'
      ),
      makeLabSentence(
        'gym_7',
        'How much protein and how many calories should I eat per day to slim down?',
        'برای لاغر شدن روزی چقدر پروتئین و چند کالری باید بخورم؟',
        '«slim down» یعنی لاغرتر شدن و فرم گرفتن بدن.'
      ),
      makeLabSentence(
        'gym_8',
        'My legs are really sore today; should I rest or do light stretching?',
        'پاهایم امروز خیلی گرفته و درد می‌کند؛ استراحت کنم یا کشش سبک انجام بدهم؟',
        '«sore» یعنی کوفتگی عضله بعد از تمرین.'
      ),
      makeLabSentence(
        'gym_9',
        'Where are the lockers and showers, and do I need to bring my own padlock?',
        'کمدها و دوش‌ها کجا هستند و آیا باید قفل شخصی خودم را بیاورم؟',
        '«locker» کمد باشگاه و «padlock» یعنی قفل آویز.'
      ),
      makeLabSentence(
        'gym_10',
        'Can I freeze my membership for two weeks while I am out of town?',
        'می‌تونم وقتی دو هفته در سفر هستم عضویتم را موقتاً فریز کنم؟',
        '«freeze my membership» یعنی نگه داشتن/تمدید زمانی عضویت هنگام سفر.'
      ),
    ],
  },
  {
    id: 'work_meetings',
    emoji: '💼',
    level: 'intermediate',
    titleEn: 'Work & Meetings',
    titleFa: 'کار، جلسه و مصاحبه',
    subtitleFa: 'تسلط روی جملات حرفه‌ای برای ارائه نظر، هماهنگی زمان و بازخورد',
    sentences: [
      {
        id: 'work_1',
        translationFa: 'موافقم، اما فکر می‌کنم قبل از نهایی‌کردن باید زمان بیشتری به تست بدهیم.',
        tipFa: 'شروع با «I see your point, but...» مخالفت را کاملاً حرفه‌ای و محترمانه می‌کند.',
        steps: [
          { text: 'more time for testing', addedText: 'more time for testing' },
          { text: 'we need more time for testing', addedText: 'we need' },
          { text: 'I think we need more time for testing', addedText: 'I think' },
          { text: 'I see your point, but I think we need more time for testing.', addedText: 'I see your point, but' },
        ],
      },
      {
        id: 'work_2',
        translationFa: 'ممکن است جلسه را بیست دقیقه جابه‌جا کنیم تا هم‌تیمی‌هایمان هم برسند؟',
        tipFa: 'فعل «push back» در جلسات یعنی اندکی به تعویق انداختن ساعت جلسه.',
        steps: [
          { text: 'by twenty minutes', addedText: 'by twenty minutes' },
          { text: 'push the meeting back by twenty minutes', addedText: 'push the meeting back' },
          { text: 'Could we push the meeting back by twenty minutes', addedText: 'Could we' },
          { text: 'Could we push the meeting back by twenty minutes so everyone can join?', addedText: 'so everyone can join?' },
        ],
      },
      {
        id: 'work_3',
        translationFa: 'در نقش قبلی‌ام، تیم را در راه‌اندازی سامانه جدید پشتیبانی هدایت کردم.',
        tipFa: 'جملات مصاحبه را وقتی پله‌ای تمرین کنید، هنگام استرس مصاحبه روان می‌مانید.',
        steps: [
          { text: 'a new support system', addedText: 'a new support system' },
          { text: 'launching a new support system', addedText: 'launching' },
          { text: 'I led the team in launching a new support system', addedText: 'I led the team in' },
          { text: 'In my previous role, I led the team in launching a new support system.', addedText: 'In my previous role,' },
        ],
      },
      {
        id: 'work_4',
        translationFa: 'ممنون می‌شوم تا پایان امروز بازخوردتان را روی پیش‌نویس برایم بفرستید.',
        tipFa: '«by the end of the day» یک عبارت طلایی برای تعیین ددلاین محترمانه است.',
        steps: [
          { text: 'by the end of the day', addedText: 'by the end of the day' },
          { text: 'your feedback by the end of the day', addedText: 'your feedback' },
          { text: 'send me your feedback by the end of the day', addedText: 'send me' },
          { text: 'I’d really appreciate it if you could send me your feedback by the end of the day.', addedText: 'I’d really appreciate it if you could' },
        ],
      },
    ],
  },
  {
    id: 'fluent_daily',
    emoji: '🗣️',
    level: 'advanced',
    titleEn: 'Natural Everyday Fluency',
    titleFa: 'روانی مکالمه پیشرفته',
    subtitleFa: 'جملات طولانی و اصطلاحی نیتیو برای بالا بردن ظرفیت حافظه گفتاری',
    sentences: [
      {
        id: 'adv_1',
        translationFa: 'اگر راستش را بخواهی، اصلاً انتظار نداشتم پروژه این‌قدر زود آماده شود.',
        tipFa: '«To be honest with you» سرعت شروع جمله را بالا می‌برد و زمان فکر کردن می‌دهد.',
        steps: [
          { text: 'ready this early', addedText: 'ready this early' },
          { text: 'to be ready this early', addedText: 'to be' },
          { text: 'I didn’t expect the project to be ready this early', addedText: 'I didn’t expect the project' },
          { text: 'To be honest with you, I didn’t expect the project to be ready this early.', addedText: 'To be honest with you,' },
        ],
      },
      {
        id: 'adv_2',
        translationFa: 'هر وقت فرصت کردی، حتماً آن کافه دنج نزدیک پارک را امتحان کن.',
        tipFa: '«Whenever you get a chance» خیلی طبیعی‌تر از «When you have time» است.',
        steps: [
          { text: 'near the park', addedText: 'near the park' },
          { text: 'that cozy café near the park', addedText: 'that cozy café' },
          { text: 'definitely check out that cozy café near the park', addedText: 'definitely check out' },
          { text: 'Whenever you get a chance, definitely check out that cozy café near the park.', addedText: 'Whenever you get a chance,' },
        ],
      },
      {
        id: 'adv_3',
        translationFa: 'چون ترافیک غیرمنتظره‌ای بود، تقریباً بیست دقیقه دیرتر رسیدیم.',
        tipFa: '«ended up arriving» یعنی در نهایت به جایی رسیدیم که برنامه‌اش را نداشتیم.',
        steps: [
          { text: 'twenty minutes late', addedText: 'twenty minutes late' },
          { text: 'arriving twenty minutes late', addedText: 'arriving' },
          { text: 'we ended up arriving twenty minutes late', addedText: 'we ended up' },
          { text: 'Because of unexpected traffic, we ended up arriving twenty minutes late.', addedText: 'Because of unexpected traffic,' },
        ],
      },
      {
        id: 'adv_4',
        translationFa: 'حالا که بهش فکر می‌کنم، تصمیم گرفتن بدون عجله خیلی عاقلانه‌تر بود.',
        tipFa: '«Come to think of it» یک عبارت فوق‌العاده نیتیو برای تغییر یا جمع‌بندی فکر است.',
        steps: [
          { text: 'without rushing', addedText: 'without rushing' },
          { text: 'decide without rushing', addedText: 'decide' },
          { text: 'it was much wiser to decide without rushing', addedText: 'it was much wiser to' },
          { text: 'Come to think of it, it was much wiser to decide without rushing.', addedText: 'Come to think of it,' },
        ],
      },
    ],
  },
];

function mapScenarioLevel(level?: string): LabLevel {
  const low = (level || '').toLowerCase();
  if (low === 'starter') return 'starter';
  if (low === 'beginner') return 'beginner';
  if (low === 'advanced' || low === 'proficient') return 'advanced';
  return 'intermediate';
}

function buildStepsFromSentence(text: string): PyramidStep[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) {
    return [{ text: text.trim(), addedText: text.trim() }];
  }
  const cutPoints: number[] =
    words.length <= 4
      ? [Math.ceil(words.length / 2), words.length]
      : words.length <= 7
      ? [2, Math.ceil(words.length * 0.65), words.length]
      : [
          Math.max(2, Math.ceil(words.length * 0.28)),
          Math.ceil(words.length * 0.52),
          Math.ceil(words.length * 0.76),
          words.length,
        ];

  const uniqueCuts = Array.from(new Set(cutPoints.filter((n) => n > 0 && n <= words.length)));
  if (uniqueCuts[uniqueCuts.length - 1] !== words.length) {
    uniqueCuts.push(words.length);
  }

  let prev = 0;
  return uniqueCuts.map((cut) => {
    const chunkText = words.slice(0, cut).join(' ');
    const addedText = words.slice(prev, cut).join(' ');
    prev = cut;
    return { text: chunkText, addedText };
  });
}

/**
 * Converts any Shadowing Scenario into a multi-step Language Lab Pack
 * so learners can drill every dialogue sentence progressively.
 */
export function buildPyramidFromScenario(scenario: Scenario): LabPack {
  const items = expandScenarioToDialogueItems(scenario).filter(
    (d) => (d.dialogue || '').trim().length > 0
  );

  const sentences: LabSentence[] = items.map((item, idx) => ({
    id: `scene_${scenario.id}_${item.id || idx}`,
    translationFa: item.translation || '',
    tipFa: item.speaker
      ? `گوینده (${item.speaker}) — پله‌به‌پله همراه با آهنگ طبیعی جمله تکرار کن.`
      : 'پله‌به‌پله همراه با آهنگ و مکث طبیعی جمله تکرار کن.',
    steps: buildStepsFromSentence(item.dialogue),
  }));

  return {
    id: `scene_${scenario.id}`,
    emoji: '🎬',
    level: mapScenarioLevel(scenario.level),
    titleEn: scenario.title,
    titleFa: scenario.title,
    subtitleFa: scenario.description || 'تمرین پله‌ای جملات این صحنه',
    sentences,
  };
}

