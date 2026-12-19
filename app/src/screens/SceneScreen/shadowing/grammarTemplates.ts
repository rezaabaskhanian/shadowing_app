export interface GrammarPromptTemplate {
  en: string;
  fa: string;
  hintFa: string;
}

export interface GrammarFamily {
  id: string;
  re: RegExp;
  badge: string;
  requiredAnyTokens: string[];
  prompts: [GrammarPromptTemplate, GrammarPromptTemplate, GrammarPromptTemplate];
}

export const GRAMMAR_FAMILIES: GrammarFamily[] = [
  {
    id: 'present_continuous',
    re: /\b(what (are|is) .+ doing|am|is|are|'m|'re|'s)\s+[a-z]{2,}ing\b|\bwhat are you doing\b/i,
    badge: 'am / is / are + -ing',
    requiredAnyTokens: ['am', 'is', 'are'],
    prompts: [
      {
        en: 'Imagine I call you right now. What are you doing?',
        fa: 'فرض کن همین الان بهت زنگ می‌زنم؛ الان مشغول چه کاری هستی؟',
        hintFa: "با ساختار I'm ...ing جواب بده.",
      },
      {
        en: 'What is someone in your family or nearby doing right now?',
        fa: 'یکی از اعضای خانواده یا اطرافیانت الان مشغول چه کاری است؟',
        hintFa: 'مثلاً: He/She is ...ing',
      },
      {
        en: 'What are you working on or learning these days?',
        fa: 'این روزها مشغول یادگیری یا انجام چه کاری هستی؟',
        hintFa: "با I'm learning / working on ... جواب بده.",
      },
    ],
  },
  {
    id: 'frequency',
    re: /\b(always|usually|sometimes|often|never|rarely)\b/i,
    badge: 'always / usually / sometimes',
    requiredAnyTokens: ['always', 'usually', 'sometimes', 'often', 'never', 'rarely'],
    prompts: [
      { en: 'What do you usually do right after you wake up?', fa: 'صبح‌ها بلافاصله بعد از بیدار شدن معمولاً چه کار می‌کنی؟', hintFa: 'در جوابت از یکی از قیدهای always، usually یا sometimes استفاده کن.' },
      { en: 'How do you usually spend your weekends?', fa: 'آخر هفته‌ها را معمولاً چطور می‌گذرانی؟', hintFa: 'مثلاً بگو: I usually ... یا I sometimes ...' },
      { en: 'How often do you cook at home or eat out?', fa: 'چند وقت یک‌بار در خانه غذا می‌پزی یا بیرون غذا می‌خوری؟', hintFa: 'با کلماتی مثل often، always یا rarely جواب بده.' },
    ],
  },
  {
    id: 'polite_request',
    re: /\b(would like|'d like|could i|can i|may i)\b/i,
    badge: 'would like / could I / can I',
    requiredAnyTokens: ['would', 'like', 'could', 'can', 'may'],
    prompts: [
      { en: 'You are at a bakery. How do you politely order a drink?', fa: 'در یک نانوایی/کافه هستی. چطور محترمانه یک نوشیدنی سفارش می‌دهی؟', hintFa: "مثلاً با I'd like ... یا Could I have ... شروع کن." },
      { en: 'You are at a restaurant. How do you ask for a window seat?', fa: 'در رستوران هستی. چطور محترمانه میز کنار پنجره می‌خواهی؟', hintFa: 'از Could I ... یا Can I ... استفاده کن.' },
      { en: 'Your hands are full at the door. How do you ask someone for help?', fa: 'دستت پر است و جلوی در هستی. چطور محترمانه از کسی کمک می‌خواهی؟', hintFa: 'مثلاً: Could you help me ... یا Can I ask ...' },
    ],
  },
  {
    id: 'used_to',
    re: /\bused to\b/i,
    badge: 'used to',
    requiredAnyTokens: ['used'],
    prompts: [
      { en: 'What hobby did you use to love when you were a child?', fa: 'بچگی‌ها به چه سرگرمی‌ای عادت داشتی و دوستش داشتی؟', hintFa: 'با ساختار I used to ... جواب بده.' },
      { en: 'What daily habit did you use to have a few years ago?', fa: 'چند سال پیش چه عادت روزانه‌ای داشتی که الان فرق کرده؟', hintFa: 'مثلاً: I used to wake up / walk / play ...' },
      { en: 'What activity did you use to do every weekend?', fa: 'قبلاً هر آخر هفته چه کاری انجام می‌دادی؟', hintFa: 'حتماً عبارت used to را در جمله‌ات به کار ببر.' },
    ],
  },
  {
    id: 'future',
    re: /\b(going to|gonna|will|'ll)\b/i,
    badge: 'going to / will',
    requiredAnyTokens: ['going', 'gonna', 'will'],
    prompts: [
      { en: 'What are you going to do tonight?', fa: 'امشب چه برنامه‌ای داری و قرار است چه کار کنی؟', hintFa: "با I'm going to ... یا I will ... جواب بده." },
      { en: 'What are you going to do next weekend?', fa: 'آخر هفته آینده قرار است چه کار کنی؟', hintFa: 'از ساختار going to یا will استفاده کن.' },
      { en: 'What is one goal or trip you will work on soon?', fa: 'یک هدف یا سفری که به‌زودی دنبالش می‌کنی چیست؟', hintFa: "مثلاً: I'm going to ... یا I will ..." },
    ],
  },
  {
    id: 'modal_advice',
    re: /\b(should|have to|need to|must)\b/i,
    badge: 'should / have to / need to',
    requiredAnyTokens: ['should', 'have', 'need', 'must'],
    prompts: [
      { en: 'Your friend is very tired after work. What advice do you give?', fa: 'دوستت بعد از کار خیلی خسته است. چه توصیه‌ای به او می‌کنی؟', hintFa: 'مثلاً با You should ... جمله بساز.' },
      { en: 'What is one important task you have to do every day?', fa: 'یک کار مهم که هر روز باید انجام دهی چیست؟', hintFa: 'از have to یا need to استفاده کن.' },
      { en: 'Before a job interview or trip, what do you need to prepare?', fa: 'قبل از یک مصاحبه شغلی یا سفر، چه چیزی باید آماده کنی؟', hintFa: 'با ساختار need to، should یا must جواب بده.' },
    ],
  },
  {
    id: 'present_perfect',
    re: /\b(have been|has been|never been|already|yet)\b|'ve\b/i,
    badge: 'have / has + p.p.',
    requiredAnyTokens: ['have', 'has', 'been', 'already', 'never', 'ever'],
    prompts: [
      { en: 'What interesting place have you visited before?', fa: 'تا حالا از چه جای جالبی دیدن کرده‌ای؟', hintFa: "با I've visited ... یا I have been to ... جواب بده." },
      { en: 'What is one thing you have already done today?', fa: 'یک کاری که امروز تا الان انجام داده‌ای چیست؟', hintFa: "از I have already ... یا I've ... استفاده کن." },
      { en: 'What food or activity have you never tried?', fa: 'چه غذا یا فعالیتی را تا حالا امتحان نکرده‌ای؟', hintFa: "مثلاً: I have never tried ..." },
    ],
  },
  {
    id: 'conditional',
    re: /\bif\b/i,
    badge: 'if ...',
    requiredAnyTokens: ['if'],
    prompts: [
      { en: 'What will you do if it rains this weekend?', fa: 'اگر این آخر هفته باران ببارد چه کار می‌کنی؟', hintFa: 'جمله‌ات را با شرط if بساز.' },
      { en: 'What do you do if you have extra free time?', fa: 'اگر وقت آزاد اضافه داشته باشی چه کار می‌کنی؟', hintFa: 'مثلاً: If I have free time, I ...' },
      { en: 'What will you do first if you visit a new city?', fa: 'اگر به یک شهر جدید سفر کنی، اول چه کار می‌کنی؟', hintFa: 'در جوابت حتماً از if استفاده کن.' },
    ],
  },
];

