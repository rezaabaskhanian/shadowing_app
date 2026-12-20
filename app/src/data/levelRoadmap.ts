export interface LevelRoadmapInfo {
  id: 'starter' | 'beginner' | 'intermediate' | 'advanced' | 'proficient';
  cefr: string;
  titleFa: string;
  titleEn: string;
  startFa: string;
  startEn: string;
  learnFa: string;
  learnEn: string;
  outcomeFa: string;
  outcomeEn: string;
}

export const LEVEL_ROADMAP: Record<string, LevelRoadmapInfo> = {
  starter: {
    id: 'starter',
    cefr: 'Pre-A1 → A1',
    titleFa: 'شروع از صفر',
    titleEn: 'Starter',
    startFa: 'آشنایی با جملات کوتاه روزمره و تلفظ پایه',
    startEn: 'Basic daily phrases & core pronunciation',
    learnFa: 'احوال‌پرسی، معرفی خود، اعداد، سفارش ساده در کافه',
    learnEn: 'Greetings, introducing yourself, numbers, simple orders',
    outcomeFa: 'پایان سطح: مکالمه‌های کوتاه ۳ تا ۴ جمله‌ای بدون استرس',
    outcomeEn: 'Outcome: Handle short 3–4 sentence everyday exchanges',
  },
  beginner: {
    id: 'beginner',
    cefr: 'A1 → A2',
    titleFa: 'مبتدی',
    titleEn: 'Beginner',
    startFa: 'عبارات کاربردی موقعیت‌های واقعی روزمره',
    startEn: 'Essential real-world survival phrases',
    learnFa: 'کافه، فرودگاه، هتل، خرید، آدرس پرسیدن و رزرو',
    learnEn: 'Café, airport, hotel, shopping, asking directions',
    outcomeFa: 'پایان سطح: انجام مستقل امور سفر و کارهای روزمره به انگلیسی',
    outcomeEn: 'Outcome: Independently manage travel & daily tasks in English',
  },
  intermediate: {
    id: 'intermediate',
    cefr: 'A2 → B1',
    titleFa: 'متوسط',
    titleEn: 'Intermediate',
    startFa: 'جملات طولانی‌تر، ریتم طبیعی و اتصال کلمات',
    startEn: 'Longer natural sentences & connected speech',
    learnFa: 'محل کار، مصاحبه، بیان نظر، حل مشکل و مکالمه روان',
    learnEn: 'Workplace, interviews, expressing opinions, problem-solving',
    outcomeFa: 'پایان سطح: مکالمه روان و طبیعی بدون مکث طولانی',
    outcomeEn: 'Outcome: Speak fluidly and naturally without long pauses',
  },
  advanced: {
    id: 'advanced',
    cefr: 'B1 → B2',
    titleFa: 'پیشرفته',
    titleEn: 'Advanced',
    startFa: 'اصطلاحات نیتیو، لحن حرفه‌ای و سرعت واقعی',
    startEn: 'Native idioms, professional tone & full speed',
    learnFa: 'مذاکره، ارائه تخصصی، بحث‌های عمیق و ظرایف لحن',
    learnEn: 'Negotiation, presentations, nuanced debates & tone',
    outcomeFa: 'پایان سطح: تسلط کامل در محیط کاری و آکادمیک با لحن نیتیو',
    outcomeEn: 'Outcome: Native-like fluency in work and academic settings',
  },
  proficient: {
    id: 'proficient',
    cefr: 'B2 → C1',
    titleFa: 'مسلط',
    titleEn: 'Proficient',
    startFa: 'گفتار سریع نیتیو و ساختارهای پیچیده',
    startEn: 'Fast native speech & complex nuance',
    learnFa: 'طنز، کنایه، گفتگوهای تخصصی و بیان دقیق ایده‌ها',
    learnEn: 'Humor, nuance, executive discussions & precision',
    outcomeFa: 'پایان سطح: درک و تولید بی‌نقص انگلیسی در هر موقعیتی',
    outcomeEn: 'Outcome: Effortless mastery across any real-world context',
  },
};

export function getLevelRoadmap(level?: string | null): LevelRoadmapInfo {
  const key = (level || 'beginner').trim().toLowerCase();
  return LEVEL_ROADMAP[key] || LEVEL_ROADMAP.beginner;
}

