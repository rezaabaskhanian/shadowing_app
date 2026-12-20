import type { PathItem, PathItemKind, PathSession, PathWeek } from '../../api/path';

export const KNOWN_PATH_KINDS: ReadonlySet<PathItemKind> = new Set<PathItemKind>([
  'scene',
  'podcast',
  'video_clip',
  'speaking_topic',
  'leitner_review',
  'weak_lines',
  'checkpoint',
  'habit_mission',
  'dictation',
  'self_intro',
  'writing',
  'verb',
  'idioms',
  'story',
]);

export interface NextStep {
  weekIndex: number;
  week: PathWeek;
  session: PathSession;
  item: PathItem;
}

export interface DisplaySession {
  session: PathSession;
  primaryItem: PathItem;
  displayNo: number;
  isReviewOrCheckpoint: boolean;
}

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export const toFa = (v: number | string): string =>
  String(v).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);

export const formatNum = (v: number | string, rtl: boolean): string =>
  rtl ? toFa(v) : String(v);

export const cleanWeekTitle = (title: string): string =>
  title.replace(/\s*\((PRE-A1|A1|A2|B1|B2|C1|C2)\)\s*$/i, '').trim();

export function cefrBadgeText(weeks: PathWeek[], t: (k: string) => string): string {
  const cefrWeeks = weeks.filter((w) => !!w.cefr);
  if (cefrWeeks.length === 0) return '';
  const from = cefrWeeks[0].cefr as string;
  const to = cefrWeeks[cefrWeeks.length - 1].cefr as string;
  if (from === to) {
    return from === 'PRE-A1' ? t('pathCefr_PRE_A1') : from;
  }
  return `${from} → ${to}`;
}

export function adjustUnlockedWeeks(weeks: PathWeek[]): PathWeek[] {
  let globalSessionIdx = 0;
  return weeks.map((w, wi) => {
    let hasUnlocked = false;
    const adjustedSessions = w.sessions.map((s) => {
      const isFirstFour = globalSessionIdx < 4;
      globalSessionIdx += 1;
      const unlocked = s.unlocked || isFirstFour;
      if (unlocked) hasUnlocked = true;
      return { ...s, unlocked };
    });
    return {
      ...w,
      unlocked: w.unlocked || hasUnlocked || wi === 0,
      sessions: adjustedSessions,
    };
  });
}

export function getPrimarySessionItem(session: PathSession): PathItem | null {
  const known = session.items.filter((it) => KNOWN_PATH_KINDS.has(it.kind));
  if (known.length === 0) return null;
  return known.find((it) => it.required) ?? known[0];
}

export function getDisplaySessions(week: PathWeek): DisplaySession[] {
  const entries = week.sessions
    .map((session) => ({ session, primaryItem: getPrimarySessionItem(session) }))
    .filter((e): e is { session: PathSession; primaryItem: PathItem } => e.primaryItem !== null);

  const hasScenes = entries.some((e) => e.primaryItem.kind === 'scene');
  if (!hasScenes) {
    return entries.map((e, idx) => ({
      session: e.session,
      primaryItem: e.primaryItem,
      displayNo: idx + 1,
      isReviewOrCheckpoint:
        e.primaryItem.kind === 'weak_lines' || e.primaryItem.kind === 'checkpoint',
    }));
  }

  const filtered = entries.filter(({ session, primaryItem }) => {
    if (primaryItem.kind === 'scene') return true;
    if (primaryItem.kind === 'weak_lines' || primaryItem.kind === 'checkpoint') {
      return session.unlocked || session.done;
    }
    return false;
  });

  return filtered.map((e, idx) => ({
    session: e.session,
    primaryItem: e.primaryItem,
    displayNo: idx + 1,
    isReviewOrCheckpoint:
      e.primaryItem.kind === 'weak_lines' || e.primaryItem.kind === 'checkpoint',
  }));
}

export function findNextStep(weeks: PathWeek[]): NextStep | null {
  for (let wi = 0; wi < weeks.length; wi++) {
    const week = weeks[wi];
    if (!week.unlocked || week.done) continue;
    for (const session of week.sessions) {
      if (!session.unlocked || session.done) continue;
      const items = session.items.filter((it) => KNOWN_PATH_KINDS.has(it.kind));
      const hasRequired = items.some((it) => it.required);
      const item = hasRequired
        ? items.find((it) => it.required && !it.done)
        : items.find((it) => !it.done);
      if (item) return { weekIndex: wi, week, session, item };
    }
  }
  return null;
}

export function currentWeekIndex(weeks: PathWeek[]): number {
  const idx = weeks.findIndex((w) => w.unlocked && !w.done);
  return idx >= 0 ? idx : Math.max(0, weeks.length - 1);
}

export function computePathProgress(weeks: PathWeek[]): {
  activeWeekPos: number;
  percent: number;
} {
  if (weeks.length === 0) return { activeWeekPos: 1, percent: 0 };
  const activeWeekPos = weeks[currentWeekIndex(weeks)]?.position ?? 1;
  const allDone = weeks.every((w) => w.done);
  if (allDone) return { activeWeekPos, percent: 100 };

  let totalReq = 0;
  let doneReq = 0;
  for (const w of weeks) {
    for (const s of w.sessions) {
      const reqItems = s.items.filter((it) => KNOWN_PATH_KINDS.has(it.kind) && it.required);
      if (reqItems.length > 0) {
        totalReq += reqItems.length;
        doneReq += reqItems.filter((it) => it.done).length;
      }
    }
  }
  const raw = totalReq > 0 ? Math.round((doneReq / totalReq) * 100) : 0;
  return { activeWeekPos, percent: Math.max(raw, 6) };
}

export function getItemDisplayTitle(
  item: PathItem,
  session: PathSession,
  t: (k: string) => string
): string {
  if (item.kind === 'checkpoint') return t('pathKind_checkpoint');
  if (item.kind === 'weak_lines') return t('pathKind_weak_lines');
  return item.title || session.title_fa || t(`pathKind_${item.kind}`);
}

export function getWeekLessonStats(week: PathWeek): { done: number; total: number } {
  const entries = week.sessions
    .map((session) => ({ session, primary: getPrimarySessionItem(session) }))
    .filter((e): e is { session: PathSession; primary: PathItem } => e.primary !== null);
  const scenes = entries.filter((e) => e.primary.kind === 'scene');
  const target = scenes.length > 0 ? scenes : entries.filter((e) => e.primary.required);
  return {
    done: target.filter((e) => e.session.done).length,
    total: target.length,
  };
}

export function getWeekBonusItems(week: PathWeek): {
  podcast: PathItem | null;
  speaking: PathItem | null;
} {
  if (week.cefr !== 'B1' && week.cefr !== 'B2' && week.cefr !== 'C1') {
    return { podcast: null, speaking: null };
  }
  let podcast: PathItem | null = null;
  let speaking: PathItem | null = null;
  for (const session of week.sessions) {
    for (const item of session.items) {
      if (!podcast && item.kind === 'podcast') podcast = item;
      if (!speaking && item.kind === 'speaking_topic') speaking = item;
    }
  }
  return { podcast, speaking };
}

