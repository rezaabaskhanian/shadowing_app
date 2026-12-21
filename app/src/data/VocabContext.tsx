import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as leitnerApi from '../api/leitner';
import type { BackendLeitnerWord } from '../api/leitner';
import { loadLeitnerExamples, removeLeitnerExample, saveLeitnerExample, type ExampleMap } from './leitnerExamples';

export const MAX_LEVEL = 5;
const STORAGE_KEY = '@leitner_box_v1';
const DAY = 24 * 60 * 60 * 1000;
const LEVEL_INTERVAL_DAYS: Record<number, number> = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 15 };

export function nextReviewFor(level: number): number {
  return Date.now() + (LEVEL_INTERVAL_DAYS[level] ?? 1) * DAY;
}

export function isDue(w: BoxWord): boolean {
  return (w.nextReview ?? 0) <= Date.now();
}

export function dueLabel(w: BoxWord, lang: 'en' | 'fa' = 'en'): string {
  const diff = (w.nextReview ?? 0) - Date.now();
  if (diff <= 0) return lang === 'fa' ? 'سررسیده' : 'Due now';
  const days = Math.ceil(diff / DAY);
  if (days === 1) return lang === 'fa' ? 'فردا' : 'Tomorrow';
  return lang === 'fa' ? `${days} روز دیگر` : `In ${days} days`;
}

export interface BoxWord {
  word: string;
  meaning: string;
  level: number;
  addedAt: number;
  nextReview: number;
  example?: string;
  id?: string;
}

const key = (w: string) => w.trim().toLowerCase();

function fromBackend(w: BackendLeitnerWord, examples: ExampleMap): BoxWord {
  const cleanWord = key(w.word);
  return {
    id: w.id,
    word: w.word,
    meaning: w.meaning,
    level: w.level,
    addedAt: w.created_at,
    nextReview: w.next_review,
    example: examples[cleanWord],
  };
}

interface AddEntry {
  word: string;
  meaning: string;
  verbMeaningId?: string;
  example?: string;
}

interface VocabContextValue {
  box: BoxWord[];
  has: (word: string) => boolean;
  add: (entry: AddEntry) => void;
  remove: (word: string) => void;
  promote: (word: string) => void;
  demote: (word: string) => void;
}

const VocabContext = createContext<VocabContextValue>({
  box: [], has: () => false, add: () => {}, remove: () => {}, promote: () => {}, demote: () => {},
});

export const VocabProvider = ({ children }: { children: React.ReactNode }) => {
  const [box, setBox] = useState<BoxWord[]>([]);
  const loaded = useRef(false);
  const boxRef = useRef<BoxWord[]>([]);
  const examplesRef = useRef<ExampleMap>({});
  useEffect(() => { boxRef.current = box; }, [box]);

  useEffect(() => {
    (async () => {
      const examples = await loadLeitnerExamples();
      examplesRef.current = examples;
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setBox(parsed.map((b: BoxWord) => ({
              ...b,
              nextReview: b.nextReview ?? Date.now(),
              example: b.example || examples[key(b.word)],
            })));
          }
        }
      } catch {
        // continue with empty box
      } finally {
        loaded.current = true;
      }

      try {
        const words = await leitnerApi.listWords();
        setBox(words.map((w) => fromBackend(w, examplesRef.current)));
      } catch {
        // keep offline box
      }
    })();
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(box)).catch(() => {});
  }, [box]);

  const has = useCallback((word: string) => box.some((b) => b.word === key(word)), [box]);

  const add = useCallback((entry: AddEntry) => {
    const w = key(entry.word);
    const ex = entry.example?.trim();
    if (ex) {
      examplesRef.current = { ...examplesRef.current, [w]: ex };
      saveLeitnerExample(w, ex).catch(() => {});
    }
    if (boxRef.current.some((b) => b.word === w)) return;
    setBox((prev) => {
      if (prev.some((b) => b.word === w)) return prev;
      return [{ word: w, meaning: entry.meaning, level: 1, addedAt: Date.now(), nextReview: Date.now(), example: ex || examplesRef.current[w] }, ...prev];
    });
    leitnerApi
      .addWord(w, entry.meaning, entry.verbMeaningId)
      .then((backendWord) => {
        setBox((prev) => prev.map((b) => (b.word === w ? fromBackend(backendWord, examplesRef.current) : b)));
      })
      .catch((err) => console.warn('[VocabContext] addWord failed:', err));
  }, []);

  const remove = useCallback((word: string) => {
    const w = key(word);
    const existing = boxRef.current.find((b) => b.word === w);
    setBox((prev) => prev.filter((b) => b.word !== w));
    if (examplesRef.current[w]) {
      const next = { ...examplesRef.current };
      delete next[w];
      examplesRef.current = next;
      removeLeitnerExample(w).catch(() => {});
    }
    if (existing?.id) {
      leitnerApi.removeWord(existing.id).catch((err) => console.warn('[VocabContext] removeWord failed:', err));
    }
  }, []);

  const promote = useCallback((word: string) => {
    const w = key(word);
    const existing = boxRef.current.find((b) => b.word === w);
    setBox((prev) => prev.map((b) => {
      if (b.word !== w) return b;
      const level = Math.min(MAX_LEVEL, b.level + 1);
      return { ...b, level, nextReview: nextReviewFor(level) };
    }));
    if (existing?.id) {
      leitnerApi.promoteWord(existing.id).catch((err) => console.warn('[VocabContext] promoteWord failed:', err));
    }
  }, []);

  const demote = useCallback((word: string) => {
    const w = key(word);
    const existing = boxRef.current.find((b) => b.word === w);
    setBox((prev) => prev.map((b) => (b.word === w ? { ...b, level: 1, nextReview: nextReviewFor(1) } : b)));
    if (existing?.id) {
      leitnerApi.demoteWord(existing.id).catch((err) => console.warn('[VocabContext] demoteWord failed:', err));
    }
  }, []);

  const value = useMemo(() => ({ box, has, add, remove, promote, demote }), [box, has, add, remove, promote, demote]);
  return <VocabContext.Provider value={value}>{children}</VocabContext.Provider>;
};

export const useVocab = () => useContext(VocabContext);
