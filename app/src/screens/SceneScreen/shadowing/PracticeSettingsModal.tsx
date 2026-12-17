import React from 'react';
import { Modal, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { BookOpen, ChevronLeft, Flame, HelpCircle, Layers, MessageCircle, Music, Sparkles, X } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import { SHADOWS } from '../../../theme/elevation';
import { REPEAT_OPTIONS, type PracticeFlowMode, type RepeatsPerStep, type TextDisplayMode } from '../../../data/PracticeSettingsContext';

interface PracticeSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  rtl: boolean;
  flowMode: PracticeFlowMode;
  onChangeFlowMode: (mode: PracticeFlowMode) => void;
  textDisplayMode: TextDisplayMode;
  onChangeTextDisplayMode: (mode: TextDisplayMode) => void;
  repeatsPerStep: RepeatsPerStep;
  onChangeRepeatsPerStep: (val: RepeatsPerStep) => void;
  progressiveShadowing: boolean;
  onToggleProgressiveShadowing: (val: boolean) => void;
  showProsodyGuide: boolean;
  onToggleProsodyGuide: (val: boolean) => void;
  onOpenGuide?: () => void;
  onOpenWarmUp?: () => void;
}

/**
 * مودال «تنظیمات تمرین»:
 * تمام گزینه‌های پیشرفته (روش ۴ مرحله‌ای / هوشمند، حباب / کارت، راهنمای ریتم و لحن،
 * راهنما و گرم‌کردن صدا) اینجا جمع شده‌اند تا صفحه‌ی اصلی تمرین کاملاً خلوت بماند.
 */
export const PracticeSettingsModal: React.FC<PracticeSettingsModalProps> = ({
  visible,
  onClose,
  rtl,
  flowMode,
  onChangeFlowMode,
  textDisplayMode,
  onChangeTextDisplayMode,
  repeatsPerStep,
  onChangeRepeatsPerStep,
  progressiveShadowing,
  onToggleProgressiveShadowing,
  showProsodyGuide,
  onToggleProsodyGuide,
  onOpenGuide,
  onOpenWarmUp,
}) => {
  const row = rtl ? styles.rowReverse : undefined;
  const tr = rtl ? styles.textRight : undefined;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity style={styles.sheet} activeOpacity={1} onPress={(e) => e.stopPropagation()}>
          <View style={styles.dragHandle} />
          <View style={[styles.header, row]}>
            <Text style={styles.title}>{rtl ? 'تنظیمات تمرین' : 'Practice Settings'}</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={10}>
              <X size={18} color="#181615" />
            </TouchableOpacity>
          </View>

          {/* سبک تمرین */}
          <Text style={[styles.sectionLabel, tr]}>
            {rtl ? 'روش تمرین' : 'Practice Mode'}
          </Text>
          <View style={[styles.segmentRow, row]}>
            <TouchableOpacity
              style={[styles.segmentBtn, flowMode === 'smart_flow' && styles.segmentBtnActive]}
              onPress={() => onChangeFlowMode('smart_flow')}
              activeOpacity={0.8}
            >
              <Sparkles size={14} color={flowMode === 'smart_flow' ? COLORS.primary : COLORS.muted} />
              <Text style={[styles.segmentText, flowMode === 'smart_flow' && styles.segmentTextActive]}>
                {rtl ? 'تکرار هوشمند (ساده)' : 'Smart Flow'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentBtn, flowMode === 'classic_steps' && styles.segmentBtnActive]}
              onPress={() => onChangeFlowMode('classic_steps')}
              activeOpacity={0.8}
            >
              <Layers size={14} color={flowMode === 'classic_steps' ? COLORS.primary : COLORS.muted} />
              <Text style={[styles.segmentText, flowMode === 'classic_steps' && styles.segmentTextActive]}>
                {rtl ? '۴ مرحله‌ای کلاسیک' : '4-Step Classic'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* محل نمایش متن */}
          <Text style={[styles.sectionLabel, tr]}>
            {rtl ? 'نمایش متن دیالوگ' : 'Text Display'}
          </Text>
          <View style={[styles.segmentRow, row]}>
            <TouchableOpacity
              style={[styles.segmentBtn, textDisplayMode === 'card' && styles.segmentBtnActive]}
              onPress={() => onChangeTextDisplayMode('card')}
              activeOpacity={0.8}
            >
              <BookOpen size={14} color={textDisplayMode === 'card' ? COLORS.primary : COLORS.muted} />
              <Text style={[styles.segmentText, textDisplayMode === 'card' && styles.segmentTextActive]}>
                {rtl ? 'کارت پایین' : 'Bottom Card'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentBtn, textDisplayMode === 'bubble' && styles.segmentBtnActive]}
              onPress={() => onChangeTextDisplayMode('bubble')}
              activeOpacity={0.8}
            >
              <MessageCircle size={14} color={textDisplayMode === 'bubble' ? COLORS.primary : COLORS.muted} />
              <Text style={[styles.segmentText, textDisplayMode === 'bubble' && styles.segmentTextActive]}>
                {rtl ? 'حباب روی تصویر' : 'Scene Bubble'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* تعداد تکرار هر مرحله */}
          <Text style={[styles.sectionLabel, tr]}>
            {rtl ? 'تعداد تکرار هر مرحله' : 'Repetitions per Stage'}
          </Text>
          <View style={[styles.segmentRow, row]}>
            {REPEAT_OPTIONS.map((opt) => {
              const active = repeatsPerStep === opt;
              const label = opt === 0 ? (rtl ? 'بی‌نهایت' : 'Loop') : (rtl ? `${opt} بار` : `${opt}x`);
              return (
                <TouchableOpacity
                  key={opt}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  onPress={() => onChangeRepeatsPerStep(opt)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* کارت یکپارچه تنظیمات و میان‌برها */}
          <View style={styles.groupedCard}>
            {/* شادویینگ پلکانی ۳ ← ۵ ← کامل */}
            <View style={[styles.switchRow, row]}>
              <View style={[styles.switchLabelWrap, row]}>
                <View style={[styles.iconBox, { backgroundColor: '#ECFDF5' }]}>
                  <Layers size={16} color="#059669" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.switchTitle, tr]}>
                    {rtl ? 'شادویینگ پلکانی (۳ ← ۵ ← کامل)' : 'Progressive Chunking'}
                  </Text>
                  <Text style={[styles.switchSub, tr]}>
                    {rtl ? 'شکستن جمله‌های طولانی به مراحل ساده' : 'Break long sentences into 3→5→full steps'}
                  </Text>
                </View>
              </View>
              <Switch
                value={progressiveShadowing}
                onValueChange={onToggleProgressiveShadowing}
                trackColor={{ false: '#E8E3DC', true: '#A7F3D0' }}
                thumbColor={progressiveShadowing ? '#059669' : '#FFFFFF'}
              />
            </View>
            <View style={styles.rowDivider} />
            {/* راهنمای ریتم و لحن */}
            <View style={[styles.switchRow, row]}>
              <View style={[styles.switchLabelWrap, row]}>
                <View style={[styles.iconBox, { backgroundColor: '#FFF0EB' }]}>
                  <Music size={16} color="#FF4D15" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.switchTitle, tr]}>
                    {rtl ? 'نمایش ریتم و لحن' : 'Prosody & Linking Guide'}
                  </Text>
                  <Text style={[styles.switchSub, tr]}>
                    {rtl ? 'نشان‌دادن تکیه و اتصال صوتی' : 'Show stress and linking markers'}
                  </Text>
                </View>
              </View>
              <Switch
                value={showProsodyGuide}
                onValueChange={onToggleProsodyGuide}
                trackColor={{ false: '#E8E3DC', true: '#FFCCBC' }}
                thumbColor={showProsodyGuide ? '#FF4D15' : '#FFFFFF'}
              />
            </View>

            {onOpenWarmUp && (
              <>
                <View style={styles.rowDivider} />
                <TouchableOpacity
                  style={[styles.actionRow, row]}
                  onPress={() => {
                    onClose();
                    onOpenWarmUp();
                  }}
                  activeOpacity={0.8}
                >
                  <View style={[styles.iconBox, { backgroundColor: '#FFF0EB' }]}>
                    <Flame size={16} color="#FF4D15" />
                  </View>
                  <Text style={[styles.actionText, tr]}>
                    {rtl ? 'گرم کردن فک و صدا (۳۰ ثانیه)' : 'Vocal & Jaw Warm-up'}
                  </Text>
                  <ChevronLeft size={16} color="#A39D96" style={rtl ? undefined : { transform: [{ rotate: '180deg' }] }} />
                </TouchableOpacity>
              </>
            )}

            {onOpenGuide && (
              <>
                <View style={styles.rowDivider} />
                <TouchableOpacity
                  style={[styles.actionRow, row]}
                  onPress={() => {
                    onClose();
                    onOpenGuide();
                  }}
                  activeOpacity={0.8}
                >
                  <View style={[styles.iconBox, { backgroundColor: '#F2EDE4' }]}>
                    <HelpCircle size={16} color="#181615" />
                  </View>
                  <Text style={[styles.actionText, tr]}>
                    {rtl ? 'راهنمای روش تمرین مکالمه' : 'Practice Method Guide'}
                  </Text>
                  <ChevronLeft size={16} color="#A39D96" style={rtl ? undefined : { transform: [{ rotate: '180deg' }] }} />
                </TouchableOpacity>
              </>
            )}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 22, 21, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#F9F7F4',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingTop: 12,
    paddingBottom: 32,
    ...SHADOWS.level2,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DED8CE',
    alignSelf: 'center',
    marginBottom: 14,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
    color: '#181615',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F2EDE4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#6B6560',
    marginBottom: 8,
    marginTop: 6,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EFECE6',
    backgroundColor: '#FFFFFF',
  },
  segmentBtnActive: {
    borderColor: '#FFCCBC',
    backgroundColor: '#FFF0EB',
  },
  segmentText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#66605B',
  },
  segmentTextActive: {
    fontFamily: FONT_FAMILY.bold,
    color: '#FF4D15',
  },
  groupedCard: {
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingHorizontal: 14,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#F4F0EA',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12,
  },
  switchLabelWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#181615',
  },
  switchSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: '#6B6560',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  actionText: {
    flex: 1,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#181615',
  },
});
