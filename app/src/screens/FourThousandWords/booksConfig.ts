export interface BookMeta {
  id: number;
  seriesId: string;
  titleFa: string;
  titleEn: string;
  cefr: string;
  ready: boolean;
}

export const BOOKS: BookMeta[] = [
  {
    id: 1,
    seriesId: '40000000-0001-0000-0000-000000000001',
    titleFa: 'کتاب ۱',
    titleEn: 'Book 1',
    cefr: 'A2',
    ready: true,
  },
  {
    id: 2,
    seriesId: '40000000-0002-0000-0000-000000000002',
    titleFa: 'کتاب ۲',
    titleEn: 'Book 2',
    cefr: 'B1',
    ready: true,
  },
  {
    id: 3,
    seriesId: '40000000-0003-0000-0000-000000000003',
    titleFa: 'کتاب ۳',
    titleEn: 'Book 3',
    cefr: 'B1+',
    ready: true,
  },
  {
    id: 4,
    seriesId: '40000000-0004-0000-0000-000000000004',
    titleFa: 'کتاب ۴',
    titleEn: 'Book 4',
    cefr: 'B2',
    ready: false,
  },
  {
    id: 5,
    seriesId: '40000000-0005-0000-0000-000000000005',
    titleFa: 'کتاب ۵',
    titleEn: 'Book 5',
    cefr: 'C1',
    ready: false,
  },
  {
    id: 6,
    seriesId: '40000000-0006-0000-0000-000000000006',
    titleFa: 'کتاب ۶',
    titleEn: 'Book 6',
    cefr: 'C2',
    ready: false,
  },
];

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export const toFa = (v: number | string): string =>
  String(v).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);

export const unitSceneId = (
  bookId: number,
  unitNo: number,
  explicitSceneId?: string
): string => {
  if (explicitSceneId) return explicitSceneId;
  const padded = unitNo < 10 ? `0${unitNo}` : String(unitNo);
  return `4000${bookId}000-0000-0000-0000-000${padded}00000001`;
};

