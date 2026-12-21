import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, Lock, Plus, Volume2 } from 'lucide-react-native';

import type { Idiom } from '../api/idioms';
import { ttsStopThenSpeak } from '../screens/SceneScreen/sceneTts';
import { FONT_FAMILY } from '../theme/typography';

interface IdiomRowProps {
  idiom: Idiom;
  saved: boolean;
  locked: boolean;
  rtl: boolean;
  onToggleLeitner: () => void;
  onUnlock: () => void;
}

export const IdiomRow: React.FC<IdiomRowProps> = React.memo(({
  idiom,
  saved,
  locked,
  rtl,
  onToggleLeitner,
  onUnlock,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;

  return (
    <TouchableOpacity
      activeOpacity={locked ? 0.8 : 1}
      disabled={!locked}
      onPress={onUnlock}
      style={[styles.card, locked && styles.cardLocked]}
    >
      <View style={[styles.topRow, rr]}>
        <View style={[styles.phraseWrap, rr]}>
          <Text style={styles.phrase}>{idiom.phrase}</Text>
          {!!idiom.level && (
            <View style={[styles.levelBadge, locked && styles.levelBadgeLocked]}>
              <Text style={[styles.levelText, locked && styles.levelTextLocked]}>{idiom.level}</Text>
            </View>
          )}
        </View>

        <View style={[styles.actionsRow, rr]}>
          {locked ? (
            <View style={styles.lockBtn}>
              <Lock size={14} color="#C2410C" strokeWidth={2.4} />
            </View>
          ) : (
            <>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => ttsStopThenSpeak(idiom.phrase)}
                activeOpacity={0.78}
                hitSlop={6}
              >
                <Volume2 size={15} color="#181615" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.iconBtn, saved && styles.savedBtn]}
                onPress={onToggleLeitner}
                activeOpacity={0.78}
                hitSlop={6}
              >
                {saved ? <Check size={15} color="#0E7C5B" strokeWidth={2.6} /> : <Plus size={15} color="#F24E1E" strokeWidth={2.4} />}
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      {locked ? (
        <Text style={[styles.lockedHint, ta]}>
          {rtl ? 'ویژه اشتراک · برای بازکردن این سطح ضربه بزن' : 'Pro level · Tap to unlock'}
        </Text>
      ) : (
        <>
          {!!idiom.meaning_fa && <Text style={[styles.meaning, ta]}>{idiom.meaning_fa}</Text>}
          {!!idiom.example_en && (
            <View style={styles.exampleBox}>
              <Text style={styles.exampleEn}>{idiom.example_en}</Text>
              {!!idiom.example_fa && <Text style={[styles.exampleFa, ta]}>{idiom.example_fa}</Text>}
            </View>
          )}
        </>
      )}
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1,
    borderColor: '#EFECE6', padding: 14, gap: 8,
  },
  cardLocked: { backgroundColor: '#FCFBF9', borderColor: '#EAE5DC' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  phraseWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  phrase: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615', writingDirection: 'ltr' },
  levelBadge: { backgroundColor: '#F5F2EC', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  levelBadgeLocked: { backgroundColor: '#FFF0EB' },
  levelText: { fontFamily: FONT_FAMILY.bold, fontSize: 10.5, color: '#57534E' },
  levelTextLocked: { color: '#C2410C' },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#F5F2EC',
    alignItems: 'center', justifyContent: 'center',
  },
  savedBtn: { backgroundColor: '#E9F7F1' },
  lockBtn: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFF0EB',
    alignItems: 'center', justifyContent: 'center',
  },
  meaning: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13.5, lineHeight: 20, color: '#181615' },
  lockedHint: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#C2410C' },
  exampleBox: { backgroundColor: '#FAF8F5', borderRadius: 12, padding: 10, gap: 3 },
  exampleEn: { fontFamily: FONT_FAMILY.regular, fontSize: 13, lineHeight: 19, color: '#3F3B37', writingDirection: 'ltr', textAlign: 'left' },
  exampleFa: { fontFamily: FONT_FAMILY.regular, fontSize: 12, lineHeight: 18, color: '#6B6560' },
});

