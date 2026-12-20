import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, CheckCircle2, ChevronRight, Mic, RotateCcw, Square, Volume2, X, XCircle } from 'lucide-react-native';

import { AudioPlayer } from '../../../components/AudioPlayer';
import type { SpokenSrsItem } from '../../../data/spokenSrs';
import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import { stitchStyles } from './StitchShadowingStyles';
import { useSpokenReview } from './useSpokenReview';

interface SpokenReviewModalProps {
  visible: boolean;
  items: SpokenSrsItem[];
  rtl: boolean;
  onClose: () => void;
  onContinueAfterDone?: () => void;
}

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const STAGE_LABELS = ['روز ۱', 'روز ۳', 'روز ۷', 'روز ۱۴'];

export const SpokenReviewModal: React.FC<SpokenReviewModalProps> = ({
  visible, items, rtl, onClose, onContinueAfterDone,
}) => {
  const insets = useSafeAreaInsets();
  const r = useSpokenReview(visible, items);
  const pct = r.total > 0 ? ((r.done ? r.total : r.index + 1) / r.total) * 100 : 100;
  const stageLabel = r.currentItem ? (rtl ? `مرور ${STAGE_LABELS[r.currentItem.stage] || 'روز ۱'}` : `Day ${r.currentItem.intervalDays} Review`) : '';

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={stitchStyles.screen}>
        <AudioPlayer
          uri={null}
          shouldPlay={false}
          actionCommand={r.audioCmd}
          actionNonce={r.audioNonce}
          onRecordingStatusUpdate={r.handleRecordingStatus}
        />

        <View style={[stitchStyles.topBar, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity style={stitchStyles.circleIconBtn} onPress={onClose} activeOpacity={0.8}>
            <X size={20} color="#181615" />
          </TouchableOpacity>
          <View style={stitchStyles.topProgressCol}>
            <View style={stitchStyles.topProgressTrack}>
              <View style={[stitchStyles.topProgressFill, { width: `${Math.max(8, pct)}%` }]} />
            </View>
            <Text style={stitchStyles.topProgressLabel}>
              {r.done
                ? (rtl ? 'پایان مرور' : 'Review Done')
                : rtl
                  ? `مرور گفتاری · ${toFa(r.index + 1)} از ${toFa(r.total)}`
                  : `Spoken Review · ${r.index + 1} of ${r.total}`}
            </Text>
          </View>
          <View style={{ width: 42 }} />
        </View>

        <View style={stitchStyles.centerArea}>
          {r.done ? (
            <View style={styles.doneCard}>
              <View style={styles.doneIcon}><CheckCircle2 size={36} color="#0E7C5B" /></View>
              <Text style={styles.doneTitle}>
                {onContinueAfterDone
                  ? (rtl ? 'عالی! حافظه‌ات گرم شد' : 'Nice! You are warmed up')
                  : (rtl ? 'مرور گفتاری امروز کامل شد!' : "Today's spoken review complete!")}
              </Text>
              <Text style={styles.doneSub}>
                {onContinueAfterDone
                  ? (rtl ? 'جملات قبلی تثبیت شدند. الان بریم سراغ درس امروز!' : "Previous lines locked in. Let's start today's lesson!")
                  : (rtl ? 'جملات مرور شده با فاصله روز ۱ ← ۳ ← ۷ در حافظه مکالمه‌ات تثبیت می‌شوند.' : 'Reviewed sentences are scheduled at Day 1 → 3 → 7 for long-term recall.')}
              </Text>
              <TouchableOpacity style={styles.doneBtn} onPress={onContinueAfterDone || onClose} activeOpacity={0.88}>
                <Text style={styles.doneBtnText}>
                  {onContinueAfterDone ? (rtl ? 'ادامه به درس امروز' : "Continue to today's lesson") : (rtl ? 'بستن' : 'Done')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : r.currentItem ? (
            <View style={[stitchStyles.card, r.passed === true && stitchStyles.cardPass, r.passed === false && stitchStyles.cardFail]}>
              <View style={stitchStyles.cardTopRow}>
                <View style={stitchStyles.structurePill}>
                  <Text style={stitchStyles.structurePillText}>{stageLabel}</Text>
                </View>
                <TouchableOpacity style={[stitchStyles.softPill, rtl && stitchStyles.rowReverse]} onPress={r.replayPrompt} activeOpacity={0.8}>
                  <Volume2 size={15} color="#181615" />
                  <Text style={stitchStyles.softPillText}>{rtl ? 'پخش سوال' : 'Play'}</Text>
                </TouchableOpacity>
              </View>

              <View style={stitchStyles.cardCenter}>
                <Text style={styles.promptEn}>{r.currentItem.promptEn}</Text>
                <Text style={[styles.promptFa, rtl && stitchStyles.textRight]}>{r.currentItem.promptFa}</Text>

                {r.checking && (
                  <View style={stitchStyles.scoringPill}>
                    <ActivityIndicator size="small" color={COLORS.primary} />
                    <Text style={stitchStyles.scoringText}>{rtl ? 'در حال بررسی...' : 'Checking...'}</Text>
                  </View>
                )}

                {!!r.errorFa && (
                  <View style={[styles.fbBox, styles.fbFail]}>
                    <Text style={[styles.fbTitle, stitchStyles.textFail]}>{r.errorFa}</Text>
                  </View>
                )}

                {r.passed === true && (
                  <View style={[styles.fbBox, styles.fbPass]}>
                    <View style={[styles.fbRow, rtl && stitchStyles.rowReverse]}>
                      <Check size={17} color="#0E7C5B" strokeWidth={2.8} />
                      <Text style={[styles.fbTitle, stitchStyles.textPass]}>
                        {rtl ? `عالی! مرور بعدی: ${toFa(r.nextDays || 3)} روز دیگر` : `Great! Next review in ${r.nextDays || 3}d`}
                      </Text>
                    </View>
                    <Text style={[styles.targetSentence, stitchStyles.textPass]}>{r.currentItem.sentence}</Text>
                  </View>
                )}

                {r.passed === false && (
                  <View style={[styles.fbBox, styles.fbFail]}>
                    <View style={[styles.fbRow, rtl && stitchStyles.rowReverse]}>
                      <XCircle size={17} color="#DC2626" />
                      <Text style={[styles.fbTitle, stitchStyles.textFail]}>
                        {rtl ? 'فردا دوباره مرور می‌کنیم' : 'Reviewing again tomorrow'}
                      </Text>
                    </View>
                    <Text style={[styles.targetSentence, stitchStyles.textFail]}>{r.currentItem.sentence}</Text>
                    <View style={stitchStyles.retryActionsRow}>
                      <TouchableOpacity style={stitchStyles.retryBtn} onPress={r.retryItem} activeOpacity={0.85}>
                        <RotateCcw size={14} color="#DC2626" />
                        <Text style={stitchStyles.retryBtnText}>{rtl ? 'تلاش دوباره' : 'Retry'}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
              <View style={{ height: 4 }} />
            </View>
          ) : null}
        </View>

        {!r.done ? (
          <View style={[stitchStyles.bottomDock, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
            <View style={stitchStyles.controlsRow}>
              <TouchableOpacity style={stitchStyles.dockSideBtn} onPress={r.replayPrompt} activeOpacity={0.8}>
                <RotateCcw size={20} color="#181615" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[stitchStyles.mainActionCircle, r.recording && stitchStyles.mainActionCircleRecording]}
                onPress={r.toggleRecord}
                activeOpacity={0.88}
              >
                {r.recording ? <Square size={24} color="#FFFFFF" fill="#FFFFFF" /> : <Mic size={30} color="#FFFFFF" />}
              </TouchableOpacity>
              <TouchableOpacity style={stitchStyles.dockSideBtn} onPress={r.nextItem} activeOpacity={0.8}>
                <ChevronRight size={20} color="#181615" />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={{ height: Math.max(insets.bottom, 20) }} />
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  doneCard: {
    backgroundColor: '#FFFFFF', borderRadius: 28, borderWidth: 1, borderColor: '#ECE7DF',
    padding: 26, alignItems: 'center', gap: 12,
  },
  doneIcon: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center' },
  doneTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 20, color: '#181615', textAlign: 'center' },
  doneSub: { fontFamily: FONT_FAMILY.medium, fontSize: 14.5, lineHeight: 23, color: '#6B6560', textAlign: 'center' },
  doneBtn: { alignSelf: 'stretch', height: 50, borderRadius: 16, backgroundColor: '#FF4512', alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  doneBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  promptEn: { fontFamily: FONT_FAMILY.bold, fontSize: 23, lineHeight: 33, color: '#181615', textAlign: 'center', writingDirection: 'ltr' },
  promptFa: { fontFamily: FONT_FAMILY.medium, fontSize: 16, lineHeight: 24, color: '#57534E', textAlign: 'center' },
  fbBox: { alignSelf: 'stretch', borderRadius: 16, padding: 12, gap: 6, alignItems: 'center' },
  fbPass: { backgroundColor: '#DCFCE7' },
  fbFail: { backgroundColor: '#FEE2E2' },
  fbRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fbTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, textAlign: 'center' },
  targetSentence: { fontFamily: FONT_FAMILY.bold, fontSize: 18, lineHeight: 27, textAlign: 'center', writingDirection: 'ltr' },
});

