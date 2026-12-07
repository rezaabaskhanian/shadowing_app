export const COLORS = {
  // زمینه‌ی سفید و کارت‌های کرمِ خیلی روشن (چیدمان «سینما»، مینیمال؛ docs/design/ui-directions).
  background: '#F9F7F4',
  backgroundSoft: '#F3EFE9',
  surface: '#FFFFFF',
  surfaceLight: '#F9F7F4',
  surfaceCard: '#FFFFFF',
  surfaceHigh: '#EFECE6',
  surfaceHighest: '#E8E3DC',

  primary: '#FF4D15',
  primaryDark: '#C23306',
  primaryContainer: '#FF7043',
  primaryLight: '#FFF0EB',
  onPrimaryContainer: '#FFE8DF',

  // Gold — فقط استریک، دستاورد و امتیاز/سکه. برای وضعیت (pending/ضعیف)،
  // آمار، دسته‌بندی یا حالتِ فعال از این توکن استفاده نکن؛ آن‌ها توکن
  // خودشان را دارند (warning/warningDeep، info، audioMine، primaryDark).
  secondary: '#fea619',
  secondaryContainer: '#684000',
  secondaryLight: 'rgba(254, 166, 25, 0.15)',

  tertiary: '#0E7C5B', // Emerald — success / positive actions
  tertiaryLight: '#E9F7F1',
  onTertiaryContainer: '#67f4b7',

  // Deprecated aliases — kept only so not-yet-migrated screens
  // (Scenes/Progress/Leitner/SceneScreen, ScenarioCard, LeitnerBoxModal,
  // WordsSheet) keep rendering sensibly until their redesign phase.
  // Remove each alias as its screen is migrated.
  accent: '#0E7C5B',
  teal: '#0E7C5B',
  amber: '#FF4D15',
  cyan: '#0E7C5B',
  orange: '#FF4D15',
  pink: '#F43F5E',

  // Neutral Text Tokens
  text: '#181615',
  textSecondary: '#66605B',
  muted: '#6B6560',
  border: '#EFECE6',
  borderLight: '#E8E3DC',

  // Scene level ramp — رمپ اختصاصی بج سطح صحنه‌ها.
  // عمداً از توکن‌های state و brand جدا نگه داشته شده تا معنیِ آن‌ها
  // (خطا، استریک/دستاورد، CTA) با «سطح» قاطی نشود. هر سه با متن سفید
  // حداقل ۶:۱ کنتراست دارند و کنار آیکن و لیبل خودشان می‌آیند،
  // پس رنگ تنها کانالِ تمایزشان نیست.
  levelStarterBg: '#0f766e',      // فیروزه‌ای — قدم اول (پایه‌تر از مبتدی)
  levelBeginnerBg: '#006e4b',     // سبز — شروع
  levelIntermediateBg: '#0b5cad', // آبی — در مسیر
  levelAdvancedBg: '#9A3412',     // نارنجیِ سوخته — تسلط
  levelProficientBg: '#1F2937',   // زغالی — حرفه‌ای (C1)

  // A/B compare — «صدای اصلی» در برابر «صدای خودت».
  // این هم محور مستقلی است و توکن خودش را دارد تا از استریک قرض نگیرد.
  audioOriginal: '#1F2937', // زغالی — صدای مرجع
  audioMine: '#0e7490',     // فیروزه‌ی تیره — صدای کاربر (با آیکن سفید ۵.۴:۱)

  // State Colors
  success: '#0E7C5B',
  successLight: 'rgba(0, 110, 75, 0.12)',
  error: '#ba1a1a',
  errorLight: 'rgba(186, 26, 26, 0.10)',
  info: '#3B82F6',
  infoLight: 'rgba(59, 130, 246, 0.12)',
  warning: '#b45309',
  // نسخه‌ی تیره‌ی warning برای *متن* روی زمینه‌ی روشن؛ خودِ warning
  // روی چیپ‌های کم‌رنگ فقط ۴.۳:۱ می‌دهد و از حد متن معمولی پایین‌تر است.
  warningDeep: '#7c3a06',
  warningLight: 'rgba(180, 83, 9, 0.12)',
  white: '#FFFFFF',
  black: '#000000',
};

/** رنگ هگز دلخواه (مثلاً از تنظیمات کاربر) را به rgba با شفافیت داده‌شده تبدیل می‌کند. */
export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const SPACING = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 40,
};

export const BORDER_RADIUS = {
  s: 4,
  m: 8,
  l: 16,
  xl: 24,
  full: 9999,
};
