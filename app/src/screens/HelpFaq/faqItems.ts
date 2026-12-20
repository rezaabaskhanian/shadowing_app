import {
  Compass,
  MessageSquare,
  Mic,
  RefreshCw,
  Shield,
  Sparkles,
  Ticket,
  Unlock,
} from 'lucide-react-native';

export type FaqCategory = 'practice' | 'progress' | 'subscription';

export interface FaqItem {
  id: string;
  category: FaqCategory;
  question: { en: string; fa: string };
  answer: { en: string; fa: string };
}

export const FAQ_ICON: Record<string, { icon: any; color: string }> = {
  'shadowing-flow': { icon: Mic, color: '#F24E1E' },
  'chat-mode': { icon: MessageSquare, color: '#2563EB' },
  'video-privacy': { icon: Shield, color: '#0E7C5B' },
  'ai-chat': { icon: Sparkles, color: '#F24E1E' },
  'autopilot-review': { icon: RefreshCw, color: '#0E7C5B' },
  'levels-path': { icon: Compass, color: '#2563EB' },
  'free-vs-sub': { icon: Unlock, color: '#0E7C5B' },
  'points-sub': { icon: Ticket, color: '#D97706' },
};

export const CATEGORY_TABS: { id: 'all' | FaqCategory; key: string }[] = [
  { id: 'all', key: 'faqCatAll' },
  { id: 'practice', key: 'faqCatPractice' },
  { id: 'progress', key: 'faqCatProgress' },
  { id: 'subscription', key: 'faqCatSubscription' },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'shadowing-flow',
    category: 'practice',
    question: {
      en: 'How does scene shadowing work?',
      fa: 'تمرین شادویینگ در صحنه‌ها چطور کار می‌کند؟',
    },
    answer: {
      en: 'First you listen to the scene dialogues on the interactive image. Then you practice 3 key sentences in steps: listen and echo along, fill 3 blanks, fill 5 blanks with green/yellow/red word feedback, and answer AI questions. In B1 you give 2-sentence answers with reasons; in B2/C1 the 3-blank step is skipped and you receive native phrasing upgrades.',
      fa: 'اول دیالوگ‌ها را روی تصویر تعاملی گوش می‌دهی. بعد ۳ جمله کلیدی را پله‌پله تمرین می‌کنی: هم‌خوانی با صوت، جای خالی ۳ کلمه‌ای، جای خالی ۵ کلمه‌ای با بازخورد رنگی کلمه‌به‌کلمه (سبز/زرد/قرمز) و در آخر سوال‌وجواب هوشمند. در B1 پاسخ ۲ جمله‌ای با دلیل تمرین می‌شود و در B2/C1 مرحله ۳ کلمه رد شده و پیشنهاد نیتیوتر می‌گیری.',
    },
  },
  {
    id: 'chat-mode',
    category: 'practice',
    question: {
      en: 'What if I am in a quiet place and cannot speak?',
      fa: 'اگر جای شلوغ یا ساکت باشم و نتوانم حرف بزنم چه؟',
    },
    answer: {
      en: 'Tap "Can\'t speak now (chat mode)" right below the microphone button in steps 2 to 4. You can type your answers in English and get the same word-by-word feedback, AI evaluation, and Leitner saving, then switch back to the mic anytime.',
      fa: 'در مراحل ۲ تا ۴ درست زیر دکمه میکروفون روی «الان نمی‌توانم صحبت کنم (حالت چت)» بزن. می‌توانی پاسخت را تایپ کنی و همان بازخورد سبز و قرمز و ارزیابی AI را بگیری و هر وقت خواستی به میکروفون برگردی.',
    },
  },
  {
    id: 'video-privacy',
    category: 'practice',
    question: {
      en: 'Are my voice recordings and weekly videos stored on the server?',
      fa: 'صدا و ویدیوهای «آلبوم رشد من» کجا ذخیره می‌شوند؟',
    },
    answer: {
      en: 'Your voice audio is used only for scoring and deleted from the server immediately after. Weekly Video Diary clips in "My Growth Album" are stored 100% locally on your phone and never uploaded to any server; only the light audio track is analyzed for green/red word feedback.',
      fa: 'فایل صوتی فقط برای نمره‌دهی استفاده می‌شود و بلافاصله از سرور پاک می‌شود. ویدیوهای هفتگی «آلبوم رشد من» ۱۰۰٪ فقط روی حافظه گوشی خودت ذخیره می‌شوند و هیچ ویدیویی به سرور ارسال نمی‌شود؛ فقط صدای آن برای بررسی سبز/قرمز کلمات تحلیل می‌شود.',
    },
  },
  {
    id: 'ai-chat',
    category: 'practice',
    question: {
      en: 'How does the 2-minute AI conversation work?',
      fa: 'مکالمه ۲ دقیقه‌ای با هوش مصنوعی چطور کار می‌کند؟',
    },
    answer: {
      en: 'After every 3 completed lessons, Home automatically invites you to a 2-minute AI conversation that mixes the structures from those 3 lessons. At the end you get a 3-line report: what you did well, 1 key correction, and 1 more native phrasing. Free users get 1 trial chat; subscribers receive an AI quota.',
      fa: 'بعد از اتمام هر ۳ درس، صفحه Home خودکار تو را به یک مکالمه ۲ دقیقه‌ای با AI دعوت می‌کند که ساختارهای همان ۳ درس را ترکیب می‌کند. در پایان یک کارنامه کوتاه ۳ خطی (نقطه قوت، ۱ اصلاح مهم و ۱ جمله نیتیوتر) می‌گیری. کاربر رایگان ۱ بار مکالمه آزمایشی دارد و مشترکان سهمیه دوره‌ای می‌گیرند.',
    },
  },
  {
    id: 'autopilot-review',
    category: 'progress',
    question: {
      en: 'How do automatic reviews, Leitner, and 4000 Words fit together?',
      fa: 'مرور خودکار، جعبه لایتنر و ۴۰۰۰ واژه چطور به هم وصل هستند؟',
    },
    answer: {
      en: 'The main Home button runs automatically: when previous sentences are due (Day 1, 3, or 7), it runs a quick 45-second voice warm-up and then moves straight into today\'s new lesson. Mistakes land automatically in your Leitner Box with TTS pronunciation, and Books 1 to 3 of 4000 Essential Words are available in the Drawer with collocations and dialogue word chips.',
      fa: 'دکمه اصلی Home خودکار مدیریت می‌شود: اگر جمله‌ای از روز ۱، ۳ یا ۷ سررسید شده باشد، اول ۴۵ ثانیه مرور صوتی سریع می‌آید و بعد مستقیم می‌روی داخل درس جدید. اشتباهات خودکار به جعبه لایتنر (با پخش صوت) اضافه می‌شوند و کتاب‌های ۱ تا ۳ از ۴۰۰۰ واژه همراه با همایندها و چیپ لغات از منو در دسترس است.',
    },
  },
  {
    id: 'levels-path',
    category: 'progress',
    question: {
      en: 'How are levels and learning paths matched?',
      fa: 'سطح من چطور به مسیر آموزشی وصل می‌شود؟',
    },
    answer: {
      en: 'There are 5 structured paths from Pre-A1 to C1. Your placement result directs you straight into the path toward your next level (for example, A2 starts the path to B1, and B1 starts the path to B2). You can also switch levels manually from the Drawer anytime. B1, B2, and C1 weeks also include quick weekly podcast and free-speaking shortcuts.',
      fa: 'اپ ۵ مسیر منظم از Pre-A1 تا C1 دارد. بعد از تعیین سطح مستقیم وارد مسیر رسیدن به سطح بعدی می‌شوی (مثلاً سطح A2 وارد مسیر تا B1 و سطح B1 وارد مسیر تا B2 می‌شود). هر زمان هم از دراور می‌توانی سطح را دستی تغییر دهی. در هفته‌های B1 تا C1 دسترسی سریع پادکست و صحبت آزاد هفته هم قرار دارد.',
    },
  },
  {
    id: 'free-vs-sub',
    category: 'subscription',
    question: {
      en: 'What is included for free vs with a subscription?',
      fa: 'چه بخش‌هایی رایگان هستند و اشتراک چه چیزی باز می‌کند؟',
    },
    answer: {
      en: 'For free you get Week 1 of your learning path, the first 5 scenes, 1 free AI conversation, the Leitner Box, and local Video Diary recording. A subscription unlocks all weeks and scenes, 4000 Essential Words, weekly podcasts and free speaking, and your AI conversation quota.',
      fa: 'در نسخه رایگان هفته اول مسیر، ۵ صحنه اول، ۱ مکالمه رایگان با AI، جعبه لایتنر و ضبط لوکال ویدیوی هفتگی در دسترس است. اشتراک تمام هفته‌ها و صحنه‌ها، آموزش ۴۰۰۰ واژه، پادکست و صحبت آزاد هفتگی و سهمیه مکالمه AI را باز می‌کند.',
    },
  },
  {
    id: 'points-sub',
    category: 'subscription',
    question: {
      en: 'How do I use my points when buying a subscription?',
      fa: 'چطور امتیازهایم را موقع خرید اشتراک خرج کنم؟',
    },
    answer: {
      en: 'On the Paywall screen, if you have at least 100 points, a toggle appears to apply them. Every 100 points adds 3 bonus days on top of your selected plan without changing the store price; any leftover points stay in your balance.',
      fa: 'در صفحه خرید اشتراک (Paywall)، اگر حداقل ۱۰۰ امتیاز داشته باشی، دکمه استفاده از امتیاز نمایش داده می‌شود. هر ۱۰۰ امتیاز، ۳ روز اضافه روی مدت پلن انتخابی اضافه می‌کند و باقیمانده امتیاز در حسابت می‌ماند.',
    },
  },
];

