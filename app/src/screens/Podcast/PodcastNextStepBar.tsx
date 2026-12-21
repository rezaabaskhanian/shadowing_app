import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  ChevronLeft, ChevronRight, Layers, MessageCircle, Mic,
  MoreHorizontal, Pause, PenLine, Play, Sparkles, Square, X,
} from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

interface ToolRowProps {
  label: string;
  sub: string;
  icon: React.ReactNode;
  rtl: boolean;
  onPress: () => void;
  showDivider?: boolean;
}

const ToolRow: React.FC<ToolRowProps> = ({ label, sub, icon, rtl, onPress, showDivider }) => {
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  return (
    <>
      {showDivider && <View style={styles.divider} />}
      <TouchableOpacity style={[styles.toolRow, rtl && styles.rowReverse]} onPress={onPress} activeOpacity={0.76}>
        <View style={styles.toolIcon}>{icon}</View>
        <View style={[styles.toolTextCol, rtl ? styles.alignEnd : styles.alignStart]}>
          <Text style={[styles.toolTitle, rtl && styles.textRight]}>{label}</Text>
          <Text style={[styles.toolSub, rtl && styles.textRight]} numberOfLines={1}>{sub}</Text>
        </View>
        <Chevron size={16} color="#A39D96" />
      </TouchableOpacity>
    </>
  );
};

interface PodcastNextStepBarProps {
  rtl: boolean;
  hasLines: boolean;
  hasScene: boolean;
  hasRoleplay: boolean;
  onOpenMyVersion: () => void;
  onOpenShadowing: () => void;
  onOpenLanguageLab: () => void;
  onOpenRoleplay: () => void;
  onOpenDictation: () => void;
  retellRecording?: boolean;
  hasRetellAudio?: boolean;
  retellPlaying?: boolean;
  onToggleRetellRecord?: () => void;
  onToggleRetellPlay?: () => void;
}

/**
 * Single primary voice action + calm bottom sheet for optional extra drills.
 */
export const PodcastNextStepBar: React.FC<PodcastNextStepBarProps> = ({
  rtl, hasLines, hasScene, hasRoleplay, onOpenMyVersion, onOpenShadowing, onOpenLanguageLab,
  onOpenRoleplay, onOpenDictation, retellRecording = false, hasRetellAudio = false,
  retellPlaying = false, onToggleRetellRecord, onToggleRetellPlay,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const rr = rtl ? styles.rowReverse : undefined;
  const hasExtras = hasScene || hasRoleplay || hasLines;
  if (!hasLines && !hasExtras) return null;

  const run = (fn: () => void) => { setSheetOpen(false); fn(); };

  return (
    <View style={styles.wrap}>
      {hasLines && (
        <TouchableOpacity style={[styles.primaryBtn, rr]} onPress={onOpenMyVersion} activeOpacity={0.88}>
          <Mic size={19} color="#FFFFFF" strokeWidth={2.3} />
          <Text style={styles.primaryText}>
            {rtl ? 'تکرار و ضبط با صدای خودت' : 'Record in your own voice'}
          </Text>
        </TouchableOpacity>
      )}

      {hasExtras && (
        <TouchableOpacity style={[styles.moreBtn, rr]} onPress={() => setSheetOpen(true)} activeOpacity={0.8}>
          <MoreHorizontal size={17} color="#57534E" />
          <Text style={styles.moreText}>
            {rtl ? 'تمرین‌های بیشتر (شادویینگ، دیکته، AI)' : 'More practice (Shadowing, Dictation, AI)'}
          </Text>
        </TouchableOpacity>
      )}

      <Modal visible={sheetOpen} transparent animationType="fade" onRequestClose={() => setSheetOpen(false)}>
        <View style={styles.backdrop}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setSheetOpen(false)} />
          <View style={styles.sheet}>
            <View style={[styles.sheetHeader, rr]}>
              <Text style={styles.sheetTitle}>{rtl ? 'تمرین‌های این اپیزود' : 'Episode practice'}</Text>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setSheetOpen(false)} hitSlop={8}>
                <X size={17} color="#181615" />
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              {hasLines && onToggleRetellRecord && (
                <ToolRow
                  label={retellRecording ? (rtl ? 'توقف ضبط بازگویی' : 'Stop Retell') : (rtl ? 'بازگویی شنیده‌ها (Retell)' : 'Retell What You Heard')}
                  sub={retellRecording ? (rtl ? 'در حال ضبط خلاصه شما...' : 'Recording your summary...') : (rtl ? 'خلاصه اپیزود را در چند جمله انگلیسی بگو' : 'Summarize this episode in 2-3 sentences')}
                  icon={retellRecording ? <Square size={15} color="#DC2626" fill="#DC2626" /> : <Mic size={17} color="#F24E1E" />}
                  rtl={rtl}
                  onPress={onToggleRetellRecord}
                />
              )}
              {hasLines && hasRetellAudio && !retellRecording && onToggleRetellPlay && (
                <ToolRow
                  label={retellPlaying ? (rtl ? 'توقف پخش صدای خودم' : 'Stop Playback') : (rtl ? 'شنیدن صدای بازگویی خودم' : 'Play My Retell')}
                  sub={rtl ? 'پخش آخرین خلاصه ضبط‌شده' : 'Listen to your latest recorded summary'}
                  icon={retellPlaying ? <Pause size={16} color="#0E7C5B" /> : <Play size={16} color="#0E7C5B" />}
                  rtl={rtl}
                  showDivider
                  onPress={onToggleRetellPlay}
                />
              )}
              {hasScene && (
                <ToolRow
                  label={rtl ? 'تمرین شادویینگ صحنه' : 'Scene Shadowing'}
                  sub={rtl ? 'خط‌به‌خط با ارزیابی تلفظ' : 'Line-by-line pronunciation feedback'}
                  icon={<Layers size={17} color="#F24E1E" />}
                  rtl={rtl}
                  showDivider={hasLines && Boolean(onToggleRetellRecord)}
                  onPress={() => run(onOpenShadowing)}
                />
              )}
              {hasRoleplay && (
                <ToolRow
                  label={rtl ? 'نقش‌آفرینی با هوش مصنوعی' : 'AI Roleplay'}
                  sub={rtl ? 'مکالمه واقعی در همین موقعیت' : 'Real chat in this situation'}
                  icon={<MessageCircle size={17} color="#181615" />}
                  rtl={rtl}
                  showDivider={hasScene}
                  onPress={() => run(onOpenRoleplay)}
                />
              )}
              {hasLines && (
                <ToolRow
                  label={rtl ? 'تمرین دیکته صوتی' : 'Audio Dictation'}
                  sub={rtl ? 'بشنو و تایپ کن' : 'Listen and type key words'}
                  icon={<PenLine size={17} color="#181615" />}
                  rtl={rtl}
                  showDivider={hasScene || hasRoleplay}
                  onPress={() => run(onOpenDictation)}
                />
              )}
              {hasScene && (
                <ToolRow
                  label={rtl ? 'آزمایشگاه زبان' : 'Language Lab'}
                  sub={rtl ? 'ساخت پله‌ای جمله‌ها' : 'Build sentences step by step'}
                  icon={<Sparkles size={17} color="#0E7C5B" />}
                  rtl={rtl}
                  showDivider
                  onPress={() => run(onOpenLanguageLab)}
                />
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  wrap: { gap: 9, marginTop: 14, marginBottom: 8 },
  primaryBtn: {
    height: 52, borderRadius: 999, backgroundColor: '#F24E1E',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    shadowColor: '#F24E1E', shadowOpacity: 0.22, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2,
  },
  primaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  moreBtn: {
    height: 44, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
  },
  moreText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#57534E' },
  backdrop: { flex: 1, backgroundColor: 'rgba(24,22,21,0.42)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FAF8F5', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, paddingBottom: 32, gap: 12 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 16.5, color: '#181615' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFECE6', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 12 },
  divider: { height: 1, backgroundColor: '#F4F0EA' },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12 },
  toolIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: '#F5F2EC', alignItems: 'center', justifyContent: 'center' },
  toolTextCol: { flex: 1, gap: 2 },
  toolTitle: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13.5, color: '#181615' },
  toolSub: { fontFamily: FONT_FAMILY.regular, fontSize: 11.5, color: '#6B6560' },
});

