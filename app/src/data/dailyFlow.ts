import AsyncStorage from '@react-native-async-storage/async-storage';

export type DailyFlowStep = 'shadowing' | 'lab' | 'recall';

export interface DailyFlowState {
  shadowing: boolean;
  lab: boolean;
  recall: boolean;
}

const EMPTY_FLOW: DailyFlowState = { shadowing: false, lab: false, recall: false };

function todayKey(): string {
  const d = new Date();
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `@daily_speaking_flow_${iso}`;
}

export async function getDailyFlowState(): Promise<DailyFlowState> {
  try {
    const raw = await AsyncStorage.getItem(todayKey());
    if (!raw) return EMPTY_FLOW;
    const parsed = JSON.parse(raw);
    return {
      shadowing: !!parsed?.shadowing,
      lab: !!parsed?.lab,
      recall: !!parsed?.recall,
    };
  } catch {
    return EMPTY_FLOW;
  }
}

export async function markDailyFlowStep(step: DailyFlowStep): Promise<void> {
  try {
    const current = await getDailyFlowState();
    if (current[step]) return;
    const next: DailyFlowState = { ...current, [step]: true };
    await AsyncStorage.setItem(todayKey(), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

