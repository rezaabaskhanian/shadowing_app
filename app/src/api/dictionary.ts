import { authFetch } from './client';

export interface DictionaryEntry {
  word: string;
  phonetic: string;
  part_of_speech: string;
  definition_en: string;
  example_en: string;
  meaning_fa: string;
}

export async function lookupDictionaryWord(
  word: string,
  context?: string
): Promise<DictionaryEntry> {
  const params = new URLSearchParams({ word: word.trim() });
  if (context && context.trim()) {
    params.set('context', context.trim());
  }
  const res = await authFetch(`/v1/dictionary?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Dictionary lookup failed (${res.status})`);
  }
  return res.json();
}

