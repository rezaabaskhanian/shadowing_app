export interface PhrasalVerbEntry {
  phrase: string;
  meaning_fa: string;
  /** الگوهای صرفی فعل (ریشه، سوم‌شخص، گذشته، ing) */
  verbs: string[];
  /** حرف اضافه / قید پس از فعل */
  particle: string;
}

const PHRASAL_VERBS: PhrasalVerbEntry[] = [
  { phrase: 'wake up', meaning_fa: 'بیدار شدن', verbs: ['wake', 'wakes', 'woke', 'woken', 'waking'], particle: 'up' },
  { phrase: 'get up', meaning_fa: 'از جا بلند شدن', verbs: ['get', 'gets', 'got', 'gotten', 'getting'], particle: 'up' },
  { phrase: 'stand up', meaning_fa: 'ایستادن / بلند شدن', verbs: ['stand', 'stands', 'stood', 'standing'], particle: 'up' },
  { phrase: 'sit down', meaning_fa: 'نشستن', verbs: ['sit', 'sits', 'sat', 'sitting'], particle: 'down' },
  { phrase: 'calm down', meaning_fa: 'آرام شدن / آرام کردن', verbs: ['calm', 'calms', 'calmed', 'calming'], particle: 'down' },
  { phrase: 'slow down', meaning_fa: 'آهسته‌تر کردن / سرعت کم کردن', verbs: ['slow', 'slows', 'slowed', 'slowing'], particle: 'down' },
  { phrase: 'hurry up', meaning_fa: 'عجله کردن', verbs: ['hurry', 'hurries', 'hurried', 'hurrying'], particle: 'up' },
  { phrase: 'check in', meaning_fa: 'پذیرش / ثبت ورود کردن', verbs: ['check', 'checks', 'checked', 'checking'], particle: 'in' },
  { phrase: 'check out', meaning_fa: 'تسویه و خروج / بررسی کردن', verbs: ['check', 'checks', 'checked', 'checking'], particle: 'out' },
  { phrase: 'pick up', meaning_fa: 'برداشتن / دنبال کسی رفتن', verbs: ['pick', 'picks', 'picked', 'picking'], particle: 'up' },
  { phrase: 'drop off', meaning_fa: 'پیاده کردن / تحویل دادن', verbs: ['drop', 'drops', 'dropped', 'dropping'], particle: 'off' },
  { phrase: 'get on', meaning_fa: 'سوار شدن (اتوبوس/قطار/هواپیما)', verbs: ['get', 'gets', 'got', 'gotten', 'getting'], particle: 'on' },
  { phrase: 'get off', meaning_fa: 'پیاده شدن', verbs: ['get', 'gets', 'got', 'gotten', 'getting'], particle: 'off' },
  { phrase: 'get in', meaning_fa: 'سوار ماشین شدن / وارد شدن', verbs: ['get', 'gets', 'got', 'gotten', 'getting'], particle: 'in' },
  { phrase: 'get out', meaning_fa: 'پیاده شدن / بیرون رفتن', verbs: ['get', 'gets', 'got', 'gotten', 'getting'], particle: 'out' },
  { phrase: 'get back', meaning_fa: 'برگشتن / پس گرفتن', verbs: ['get', 'gets', 'got', 'gotten', 'getting'], particle: 'back' },
  { phrase: 'get along', meaning_fa: 'کنار آمدن / رابطه خوب داشتن', verbs: ['get', 'gets', 'got', 'gotten', 'getting'], particle: 'along' },
  { phrase: 'get over', meaning_fa: 'بهبود یافتن / فراموش کردن', verbs: ['get', 'gets', 'got', 'gotten', 'getting'], particle: 'over' },
  { phrase: 'take off', meaning_fa: 'پرواز کردن / درآوردن لباس', verbs: ['take', 'takes', 'took', 'taken', 'taking'], particle: 'off' },
  { phrase: 'put on', meaning_fa: 'پوشیدن / به تن کردن', verbs: ['put', 'puts', 'putting'], particle: 'on' },
  { phrase: 'try on', meaning_fa: 'پرو کردن (لباس/کفش)', verbs: ['try', 'tries', 'tried', 'trying'], particle: 'on' },
  { phrase: 'put off', meaning_fa: 'به تعویق انداختن', verbs: ['put', 'puts', 'putting'], particle: 'off' },
  { phrase: 'put away', meaning_fa: 'جمع کردن / سر جایش گذاشتن', verbs: ['put', 'puts', 'putting'], particle: 'away' },
  { phrase: 'turn on', meaning_fa: 'روشن کردن', verbs: ['turn', 'turns', 'turned', 'turning'], particle: 'on' },
  { phrase: 'turn off', meaning_fa: 'خاموش کردن', verbs: ['turn', 'turns', 'turned', 'turning'], particle: 'off' },
  { phrase: 'turn up', meaning_fa: 'زیاد کردن صدا / پیدایش شدن', verbs: ['turn', 'turns', 'turned', 'turning'], particle: 'up' },
  { phrase: 'turn down', meaning_fa: 'کم کردن صدا / رد کردن پیشنهاد', verbs: ['turn', 'turns', 'turned', 'turning'], particle: 'down' },
  { phrase: 'look for', meaning_fa: 'دنبال چیزی گشتن', verbs: ['look', 'looks', 'looked', 'looking'], particle: 'for' },
  { phrase: 'look after', meaning_fa: 'مراقبت کردن از', verbs: ['look', 'looks', 'looked', 'looking'], particle: 'after' },
  { phrase: 'look up', meaning_fa: 'جستجو کردن (کلمه/اطلاعات)', verbs: ['look', 'looks', 'looked', 'looking'], particle: 'up' },
  { phrase: 'look forward to', meaning_fa: 'بی‌صبرانه منتظر بودن', verbs: ['look', 'looks', 'looked', 'looking'], particle: 'forward to' },
  { phrase: 'find out', meaning_fa: 'فهمیدن / کشف کردن', verbs: ['find', 'finds', 'found', 'finding'], particle: 'out' },
  { phrase: 'figure out', meaning_fa: 'سر درآوردن / حل کردن', verbs: ['figure', 'figures', 'figured', 'figuring'], particle: 'out' },
  { phrase: 'work out', meaning_fa: 'ورزش کردن / خوب پیش رفتن', verbs: ['work', 'works', 'worked', 'working'], particle: 'out' },
  { phrase: 'hang out', meaning_fa: 'وقت گذراندن با دوستان', verbs: ['hang', 'hangs', 'hung', 'hanging'], particle: 'out' },
  { phrase: 'hang up', meaning_fa: 'قطع کردن تلفن', verbs: ['hang', 'hangs', 'hung', 'hanging'], particle: 'up' },
  { phrase: 'hold on', meaning_fa: 'صبر کردن / پشت خط ماندن', verbs: ['hold', 'holds', 'held', 'holding'], particle: 'on' },
  { phrase: 'carry on', meaning_fa: 'ادامه دادن', verbs: ['carry', 'carries', 'carried', 'carrying'], particle: 'on' },
  { phrase: 'go on', meaning_fa: 'ادامه دادن / اتفاق افتادن', verbs: ['go', 'goes', 'went', 'gone', 'going'], particle: 'on' },
  { phrase: 'go out', meaning_fa: 'بیرون رفتن', verbs: ['go', 'goes', 'went', 'gone', 'going'], particle: 'out' },
  { phrase: 'come in', meaning_fa: 'وارد شدن', verbs: ['come', 'comes', 'came', 'coming'], particle: 'in' },
  { phrase: 'come back', meaning_fa: 'برگشتن', verbs: ['come', 'comes', 'came', 'coming'], particle: 'back' },
  { phrase: 'come up with', meaning_fa: 'به فکر رسیدن / ایده دادن', verbs: ['come', 'comes', 'came', 'coming'], particle: 'up with' },
  { phrase: 'give up', meaning_fa: 'تسلیم شدن / ترک کردن', verbs: ['give', 'gives', 'gave', 'given', 'giving'], particle: 'up' },
  { phrase: 'give back', meaning_fa: 'پس دادن', verbs: ['give', 'gives', 'gave', 'given', 'giving'], particle: 'back' },
  { phrase: 'run out of', meaning_fa: 'تمام کردن / کم آوردن', verbs: ['run', 'runs', 'ran', 'running'], particle: 'out of' },
  { phrase: 'set up', meaning_fa: 'راه‌اندازی / تنظیم کردن', verbs: ['set', 'sets', 'setting'], particle: 'up' },
  { phrase: 'sign up', meaning_fa: 'ثبت‌نام کردن', verbs: ['sign', 'signs', 'signed', 'signing'], particle: 'up' },
  { phrase: 'fill out', meaning_fa: 'پر کردن فرم', verbs: ['fill', 'fills', 'filled', 'filling'], particle: 'out' },
  { phrase: 'write down', meaning_fa: 'یادداشت کردن', verbs: ['write', 'writes', 'wrote', 'written', 'writing'], particle: 'down' },
  { phrase: 'take care of', meaning_fa: 'مراقبت کردن از', verbs: ['take', 'takes', 'took', 'taken', 'taking'], particle: 'care of' },
  { phrase: 'throw away', meaning_fa: 'دور انداختن', verbs: ['throw', 'throws', 'threw', 'thrown', 'throwing'], particle: 'away' },
  { phrase: 'clean up', meaning_fa: 'تمیز و مرتب کردن', verbs: ['clean', 'cleans', 'cleaned', 'cleaning'], particle: 'up' },
  { phrase: 'show up', meaning_fa: 'پیدایش شدن / حاضر شدن', verbs: ['show', 'shows', 'showed', 'shown', 'showing'], particle: 'up' },
  { phrase: 'speak up', meaning_fa: 'بلندتر صحبت کردن', verbs: ['speak', 'speaks', 'spoke', 'spoken', 'speaking'], particle: 'up' },
  { phrase: 'pay back', meaning_fa: 'پس دادن پول', verbs: ['pay', 'pays', 'paid', 'paying'], particle: 'back' },
  { phrase: 'point out', meaning_fa: 'اشاره کردن / متذکر شدن', verbs: ['point', 'points', 'pointed', 'pointing'], particle: 'out' },
  { phrase: 'make up', meaning_fa: 'آشتی کردن / جبران کردن / ساختن داستان', verbs: ['make', 'makes', 'made', 'making'], particle: 'up' },
  { phrase: 'break down', meaning_fa: 'خراب شدن (ماشین/دستگاه)', verbs: ['break', 'breaks', 'broke', 'broken', 'breaking'], particle: 'down' },
  { phrase: 'bring up', meaning_fa: 'مطرح کردن موضوع / بزرگ کردن', verbs: ['bring', 'brings', 'brought', 'bringing'], particle: 'up' },
  { phrase: 'call back', meaning_fa: 'دوباره تماس گرفتن', verbs: ['call', 'calls', 'called', 'calling'], particle: 'back' },
  { phrase: 'catch up', meaning_fa: 'جبران کردن / رسیدن به', verbs: ['catch', 'catches', 'caught', 'catching'], particle: 'up' },
  { phrase: 'cut down on', meaning_fa: 'کم کردن مصرف', verbs: ['cut', 'cuts', 'cutting'], particle: 'down on' },
  { phrase: 'eat out', meaning_fa: 'بیرون غذا خوردن', verbs: ['eat', 'eats', 'ate', 'eaten', 'eating'], particle: 'out' },
  { phrase: 'end up', meaning_fa: 'در نهایت به جایی رسیدن', verbs: ['end', 'ends', 'ended', 'ending'], particle: 'up' },
  { phrase: 'warm up', meaning_fa: 'گرم کردن', verbs: ['warm', 'warms', 'warmed', 'warming'], particle: 'up' },
  { phrase: 'watch out', meaning_fa: 'مراقب بودن', verbs: ['watch', 'watches', 'watched', 'watching'], particle: 'out' },
  { phrase: 'ask for', meaning_fa: 'درخواست کردن', verbs: ['ask', 'asks', 'asked', 'asking'], particle: 'for' },
  { phrase: 'wait for', meaning_fa: 'منتظر ماندن', verbs: ['wait', 'waits', 'waited', 'waiting'], particle: 'for' },
  { phrase: 'deal with', meaning_fa: 'سر و کله زدن / رسیدگی کردن', verbs: ['deal', 'deals', 'dealt', 'dealing'], particle: 'with' },
  { phrase: 'depend on', meaning_fa: 'بستگی داشتن به', verbs: ['depend', 'depends', 'depended', 'depending'], particle: 'on' },
  { phrase: 'pass out', meaning_fa: 'بیهوش شدن / پخش کردن', verbs: ['pass', 'passes', 'passed', 'passing'], particle: 'out' },
  { phrase: 'take out', meaning_fa: 'بیرون بردن / بیرون آوردن', verbs: ['take', 'takes', 'took', 'taken', 'taking'], particle: 'out' },
  { phrase: 'dress up', meaning_fa: 'لباس شیک پوشیدن', verbs: ['dress', 'dresses', 'dressed', 'dressing'], particle: 'up' },
  { phrase: 'meet up', meaning_fa: 'قرار گذاشتن و دیدار کردن', verbs: ['meet', 'meets', 'met', 'meeting'], particle: 'up' },
  { phrase: 'stay up', meaning_fa: 'تا دیر وقت بیدار ماندن', verbs: ['stay', 'stays', 'stayed', 'staying'], particle: 'up' },
];

export interface DetectedPhrasalVerb {
  phrase: string;
  meaning_fa: string;
}

/**
 * پیدا کردن فعل‌های عبارتی (Phrasal Verbs) داخل جمله انگلیسی، حتی با صرف فعل
 * یا وجود مفعول کوتاه بین فعل و حرف اضافه (مثل pick it up).
 */
export function matchPhrasalVerbs(sentence: string): DetectedPhrasalVerb[] {
  const clean = (sentence || '').trim();
  if (!clean) return [];

  const found: DetectedPhrasalVerb[] = [];
  for (const pv of PHRASAL_VERBS) {
    const verbAlt = pv.verbs.join('|');
    const particleEsc = pv.particle.replace(/\s+/g, '\\s+');
    // حداکثر ۲ کلمه مفعول بین فعل و particle را هم پشتیبانی می‌کنیم (مثلاً turn the TV off)
    const re = new RegExp(`\\b(?:${verbAlt})(?:\\s+[a-z']+){0,2}\\s+${particleEsc}\\b`, 'i');
    if (re.test(clean)) {
      found.push({ phrase: pv.phrase, meaning_fa: pv.meaning_fa });
    }
  }
  return found;
}

