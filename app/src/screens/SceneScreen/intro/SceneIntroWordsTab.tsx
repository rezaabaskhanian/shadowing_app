import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookOpen, MapPin, MessageCircle } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import type { Scenario, WordEntry } from '../../../data/scenarios';

const WORDS_PREVIEW_COUNT = 8;

interface SceneIntroWordsTabProps {
  scenario: Scenario | null;
  onSelectWord: (word: string) => void;
  rtl: boolean;
  t: (key: string) => string;
}

export const SceneIntroWordsTab: React.FC<SceneIntroWordsTabProps> = ({
  scenario,
  onSelectWord,
  rtl,
  t,
}) => {
  const row = rtl && styles.rowReverse;
  const tr = rtl && styles.textRight;
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const groups = useMemo(
    () =>
      (scenario?.hotspots || [])
        .map((h) => {
          const seen = new Set<string>();
          const words: WordEntry[] = [];
          for (const d of h.conversation?.dialogues || []) {
            for (const w of d.words || []) {
              const key = (w.word || '').trim().toLowerCase();
              if (!key || seen.has(key)) continue;
              seen.add(key);
              words.push(w);
            }
          }
          return { id: h.id, name: h.conversation?.title || '', words };
        })
        .filter((g) => g.words.length > 0),
    [scenario?.hotspots]
  );

  if (groups.length === 0) {
    return (
      <View style={styles.card}>
        <Text style={[styles.subText, tr]}>
          {rtl
            ? 'واژه‌ای برای این صحنه ثبت نشده است.'
            : 'No vocabulary words are available for this scene yet.'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={[styles.header, row]}>
        <View style={styles.iconCircle}>
          <MessageCircle size={16} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, tr]}>{t('sceneWordsTitle')}</Text>
          <Text style={[styles.subText, tr]}>
            {rtl ? 'برای باز شدن دیکشنری، روی هر کلمه بزنید' : 'Tap any word for dictionary'}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        {groups.map((group) => {
          const expanded = !!expandedGroups[group.id];
          const visible = expanded ? group.words : group.words.slice(0, WORDS_PREVIEW_COUNT);
          const hiddenCount = group.words.length - visible.length;

          return (
            <View key={group.id} style={styles.wordGroup}>
              {!!group.name && (
                <View style={[styles.groupHeader, row]}>
                  <MapPin size={13} color={COLORS.textSecondary} />
                  <Text style={styles.groupName}>{group.name}</Text>
                </View>
              )}

              <View style={[styles.chipsWrap, row]}>
                {visible.map((w) => (
                  <TouchableOpacity
                    key={w.word}
                    activeOpacity={0.8}
                    style={styles.wordChip}
                    onPress={() => onSelectWord(w.word)}
                  >
                    <View style={[styles.chipTopRow, row]}>
                      <BookOpen size={11} color="#FF4D15" />
                      <Text style={styles.chipWord}>{w.word}</Text>
                    </View>
                    {!!w.meaning && <Text style={styles.chipMeaning}>{w.meaning}</Text>}
                  </TouchableOpacity>
                ))}
              </View>

              {(hiddenCount > 0 || expanded) && group.words.length > WORDS_PREVIEW_COUNT && (
                <TouchableOpacity
                  onPress={() =>
                    setExpandedGroups((prev) => ({ ...prev, [group.id]: !expanded }))
                  }
                >
                  <Text style={[styles.toggleText, tr]}>
                    {expanded
                      ? t('sceneWordsLess')
                      : t('sceneWordsMore').replace('{count}', String(hiddenCount))}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EFECE6',
    padding: 16, marginBottom: 16, shadowColor: '#181615', shadowOpacity: 0.04,
    shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  subText: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#6B6560', marginTop: 2 },
  body: { marginTop: 12, gap: 12 },
  wordGroup: { gap: 8 },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  groupName: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#697082' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wordChip: {
    alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1,
    borderColor: '#EFECE6', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 7,
  },
  chipTopRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chipWord: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#191C21' },
  chipMeaning: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#697082', marginTop: 1 },
  toggleText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12, color: '#FF4D15' },
});

