import AsyncStorage from '@react-native-async-storage/async-storage';

const EXAMPLES_KEY = '@leitner_examples_v1';

export type ExampleMap = Record<string, string>;

export async function loadLeitnerExamples(): Promise<ExampleMap> {
  try {
    const raw = await AsyncStorage.getItem(EXAMPLES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ExampleMap) : {};
  } catch {
    return {};
  }
}

export async function saveLeitnerExample(word: string, example: string): Promise<void> {
  const cleanWord = word.trim().toLowerCase();
  const cleanExample = example.trim();
  if (!cleanWord || !cleanExample) return;
  try {
    const map = await loadLeitnerExamples();
    map[cleanWord] = cleanExample;
    await AsyncStorage.setItem(EXAMPLES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export async function removeLeitnerExample(word: string): Promise<void> {
  const cleanWord = word.trim().toLowerCase();
  if (!cleanWord) return;
  try {
    const map = await loadLeitnerExamples();
    if (!(cleanWord in map)) return;
    delete map[cleanWord];
    await AsyncStorage.setItem(EXAMPLES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

