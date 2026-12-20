import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChevronDown, ChevronUp, Compass, Mic, X } from 'lucide-react-native';

import { setMyLevel, type MyLevel, type SceneLevel } from '../../api/assessment';
import { LEVEL_ROADMAP } from '../../data/levelRoadmap';
import { FONT_FAMILY } from '../../theme/typography';

const LEVEL_ORDER: SceneLevel[] = ['starter', 'beginner', 'intermediate', 'advanced', 'proficient'];
const seenKey = (userId: string) => `@lingoflow_level_prompt_seen_${userId}`;

interface WelcomeLevelModalProps {
  userId?: string;
  myLevel: MyLevel | null;
  hasPlacementTest: boolean;
  rtl: boolean;
  onStartPlacementTest: () => void;
  onLevelSelected: (level: MyLevel) => void;
}

export const WelcomeLevelModal: React.FC<WelcomeLevelModalProps> = ({
  userId, myLevel, hasPlacementTest, rtl, onStartPlacementTest, onLevelSelected,
}) => {
  const [visible, setVisible] = useState(false);
  const [manualOpen, setManualOpen] = useState(!hasPlacementTest);
  const [savingId, setSavingId] = useState<SceneLevel | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => { setManualOpen(!hasPlacementTest); }, [hasPlacementTest]);

  useEffect(() => {
    if (!userId || !myLevel) return;
    if (myLevel.source !== 'default') { setVisible(false); return; }
    let active = true;
    AsyncStorage.getItem(seenKey(userId))
      .then((val) => { if (active && val !== '1') setVisible(true); })
      .catch(() => {});
    return () => { active = false; };
  }, [userId, myLevel]);

  const markSeen = () => {
    if (userId) AsyncStorage.setItem(seenKey(userId), '1').catch(() => {});
    setVisible(false);
  };

  const handlePickLevel = async (levelId: SceneLevel) => {
    if (savingId) return;
    setErrorMsg('');
    setSavingId(levelId);
    try {
      const updated = await setMyLevel(levelId);
      markSeen();
      onLevelSelected(updated);
    } catch {
      setErrorMsg(rtl ? 'ذخیره سطح انجام نشد. دوباره امتحان کن.' : 'Could not save level.');
    } finally {
      setSavingId(null);
    }
  };

  const handleStartTest = () => {
    markSeen();
    onStartPlacementTest();
  };

  const ta = rtl ? styles.textRight : styles.textLeft;
  const rr = rtl ? styles.rowReverse : undefined;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={markSeen}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={[styles.header, rr]}>
            <View style={styles.headerText}>
              <Text style={[styles.title, ta]}>
                {rtl ? 'سطح شروع تو چیه؟' : 'What is your starting level?'}
              </Text>
              <Text style={[styles.sub, ta]}>
                {rtl
                  ? 'تا مسیر یادگیری و صحنه‌ها دقیقاً مطابق سطح تو چیده شوند.'
                  : 'So your path and scenes match your exact level.'}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={markSeen} hitSlop={8}>
              <X size={18} color="#181615" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {hasPlacementTest && (
              <View style={styles.testCard}>
                <View style={[styles.testTop, rr]}>
                  <View style={styles.testIcon}><Mic size={20} color="#F24E1E" /></View>
                  <View style={styles.recPill}>
                    <Text style={styles.recPillText}>
                      {rtl ? 'پیشنهادی · ۳ تا ۵ دقیقه' : 'Recommended · 3 to 5 min'}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.cardTitle, ta]}>{rtl ? 'تست تعیین سطح' : 'Placement test'}</Text>
                <Text style={[styles.cardSub, ta]}>
                  {rtl
                    ? 'لغت، شنیدار و تکرار کوتاه برای پیدا کردن سطح دقیق تو و ورود مستقیم به مسیر درست.'
                    : 'Quick vocab, listening, and repeat checks to place you in the right path.'}
                </Text>
                <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.88} onPress={handleStartTest}>
                  <Text style={styles.primaryBtnText}>
                    {rtl ? 'شروع تست تعیین سطح' : 'Start placement test'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.manualCard}>
              <TouchableOpacity
                style={[styles.manualHeader, rr]}
                activeOpacity={0.8}
                onPress={() => setManualOpen((v) => !v)}
              >
                <View style={[styles.manualTitleRow, rr]}>
                  <View style={styles.manualIcon}><Compass size={18} color="#0E7C5B" /></View>
                  <Text style={[styles.cardTitle, ta]}>
                    {rtl ? 'خودم سطحم را انتخاب می‌کنم' : 'Choose my level manually'}
                  </Text>
                </View>
                {manualOpen ? <ChevronUp size={18} color="#6B6560" /> : <ChevronDown size={18} color="#6B6560" />}
              </TouchableOpacity>

              {manualOpen && (
                <View style={styles.levelList}>
                  {LEVEL_ORDER.map((id) => {
                    const info = LEVEL_ROADMAP[id];
                    const busy = savingId === id;
                    return (
                      <TouchableOpacity
                        key={id}
                        style={[styles.levelRow, rr]}
                        activeOpacity={0.8}
                        disabled={Boolean(savingId)}
                        onPress={() => handlePickLevel(id)}
                      >
                        <Text style={[styles.levelTitle, ta]}>{rtl ? info.titleFa : info.titleEn}</Text>
                        {busy ? (
                          <ActivityIndicator size="small" color="#F24E1E" />
                        ) : (
                          <View style={styles.cefrPill}>
                            <Text style={styles.cefrText}>{info.cefr}</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  backdrop: { flex: 1, backgroundColor: 'rgba(24,22,21,0.48)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FAF8F5', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 18, paddingBottom: 26, maxHeight: '88%' },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingHorizontal: 18, marginBottom: 14, gap: 10 },
  headerText: { flex: 1, gap: 4 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 19, color: '#181615' },
  sub: { fontFamily: FONT_FAMILY.regular, fontSize: 13, lineHeight: 20, color: '#6B6560' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFECE6', alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 18, gap: 12, paddingBottom: 12 },
  testCard: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', padding: 16, gap: 8 },
  testTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  testIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center' },
  recPill: { backgroundColor: '#FFF0EB', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  recPillText: { fontFamily: FONT_FAMILY.bold, fontSize: 11, color: '#C2410C' },
  cardTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  cardSub: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, lineHeight: 19, color: '#6B6560' },
  primaryBtn: { marginTop: 6, height: 48, borderRadius: 999, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#FFFFFF' },
  manualCard: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 14, paddingVertical: 12 },
  manualHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  manualTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  manualIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: '#E9F7F1', alignItems: 'center', justifyContent: 'center' },
  levelList: { marginTop: 12, gap: 8 },
  levelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FAF8F5', borderWidth: 1, borderColor: '#EFECE6', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  levelTitle: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: '#181615' },
  cefrPill: { backgroundColor: '#E9F7F1', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  cefrText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#0E7C5B' },
  errorText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#DC2626', textAlign: 'center' },
});
