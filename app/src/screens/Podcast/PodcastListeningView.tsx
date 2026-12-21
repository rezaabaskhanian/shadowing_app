import React, { useState } from 'react';
import { Image, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Check, ChevronLeft, ChevronRight, Layers, MessageCircle, Mic, Pause, PenLine, Play, Sparkles, Square } from 'lucide-react-native';

import { absUrl } from '../../api/config';
import type { Podcast } from '../../api/podcasts';
type PodcastVocab = Podcast['vocabulary'][number];
import { Slideshow } from '../../components/Slideshow';
import { FONT_FAMILY } from '../../theme/typography';

interface PodcastListeningViewProps {
  slideUris: string[];
  activeSlide: number;
  playing: boolean;
  coverUrl?: string;
  description?: string;
  autoplay: boolean;
  nextTitle?: string;
  onToggleAutoplay: (val: boolean) => void;
  vocabulary: PodcastVocab[];
  addedVocab: Set<string>;
  onAddVocab: (v: PodcastVocab) => void;
  onAddAllVocab: () => void;
  hasLines: boolean;
  hasScene: boolean;
  hasRoleplay: boolean;
  retellRecording: boolean;
  hasRetellAudio: boolean;
  retellPlaying: boolean;
  rtl: boolean;
  onOpenMyVersion: () => void;
  onToggleRetellRecord: () => void;
  onToggleRetellPlay: () => void;
  onOpenShadowing: () => void;
  onOpenRoleplay: () => void;
  onOpenDictation: () => void;
  onOpenLanguageLab: () => void;
}

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const PodcastListeningView: React.FC<PodcastListeningViewProps> = ({
  slideUris, activeSlide, playing, coverUrl, description, autoplay, nextTitle, onToggleAutoplay,
  vocabulary, addedVocab, onAddVocab, onAddAllVocab, hasLines, hasScene, hasRoleplay,
  retellRecording, hasRetellAudio, retellPlaying, rtl,
  onOpenMyVersion, onToggleRetellRecord, onToggleRetellPlay, onOpenShadowing, onOpenRoleplay, onOpenDictation, onOpenLanguageLab,
}) => {
  const [subTab, setSubTab] = useState<'vocab' | 'practice'>(vocabulary.length > 0 ? 'vocab' : 'practice');
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  const renderPracticeRow = (label: string, icon: React.ReactNode, onPress: () => void, divider = false) => (
    <>
      {divider && <View style={styles.hairline} />}
      <TouchableOpacity style={[styles.row, rr]} activeOpacity={0.76} onPress={onPress}>
        <View style={styles.rowLeft}>
          {icon}
          <Text style={styles.rowTitle}>{label}</Text>
        </View>
        <Chevron size={16} color="#78716C" />
      </TouchableOpacity>
    </>
  );

  return (
    <View style={styles.wrap}>
      {slideUris.length > 0 ? (
        <Slideshow uris={slideUris} activeIndex={activeSlide} playing={playing} style={styles.cover} />
      ) : coverUrl ? (
        <Image source={{ uri: absUrl(coverUrl) }} style={styles.cover} resizeMode="cover" />
      ) : null}

      {!!description && <Text style={[styles.desc, ta]}>{description}</Text>}

      <View style={[styles.autoplayRow, rr]}>
        <Text style={[styles.autoplayText, ta]} numberOfLines={1}>
          {nextTitle ? (rtl ? `پخش خودکار بعدی: ${nextTitle}` : `Autoplay next: ${nextTitle}`) : (rtl ? 'پخش خودکار قسمت بعدی' : 'Autoplay next episode')}
        </Text>
        <Switch value={autoplay} onValueChange={onToggleAutoplay} trackColor={{ false: '#E2DDD5', true: '#E84C22' }} thumbColor="#FFFFFF" />
      </View>

      <View style={styles.segment}>
        <TouchableOpacity style={[styles.segBtn, subTab === 'vocab' && styles.segActive]} onPress={() => setSubTab('vocab')} activeOpacity={0.82}>
          <Text style={[styles.segText, subTab === 'vocab' && styles.segTextActive]}>
            {rtl ? `واژگان کلیدی (${toFa(vocabulary.length)})` : `Key vocab (${vocabulary.length})`}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.segBtn, subTab === 'practice' && styles.segActive]} onPress={() => setSubTab('practice')} activeOpacity={0.82}>
          <Text style={[styles.segText, subTab === 'practice' && styles.segTextActive]}>
            {rtl ? 'تمرین‌های اپیزود' : 'Episode practice'}
          </Text>
        </TouchableOpacity>
      </View>

      {subTab === 'vocab' ? (
        <View style={styles.section}>
          {vocabulary.length > 0 && (
            <View style={[styles.vocabHead, rr]}>
              <Text style={styles.vocabHeadTitle}>{rtl ? 'واژگان و کالوکیشن‌ها' : 'Words & collocations'}</Text>
              <TouchableOpacity onPress={onAddAllVocab} activeOpacity={0.78}>
                <Text style={styles.addAllText}>{rtl ? '+ افزودن همه به لایتنر' : '+ Add all'}</Text>
              </TouchableOpacity>
            </View>
          )}
          {vocabulary.map((v, i) => {
            const added = addedVocab.has(v.word.toLowerCase());
            return (
              <View key={`${v.word}-${i}`} style={[styles.vocabRow, i > 0 && styles.hairline, rr]}>
                <View style={[styles.vocabTextWrap, rr]}>
                  <Text style={styles.vocabWord}>{v.word}</Text>
                  <Text style={styles.vocabMeaning} numberOfLines={1}>{v.meaning_fa}</Text>
                </View>
                <TouchableOpacity style={[styles.addPill, added && styles.addPillDone]} onPress={() => onAddVocab(v)} disabled={added} activeOpacity={0.78}>
                  {added ? <Check size={13} color="#0E7C5B" strokeWidth={2.5} /> : <Text style={styles.addPillText}>{rtl ? '+ لایتنر' : '+ Save'}</Text>}
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.section}>
          {hasLines && (
            <TouchableOpacity style={[styles.primaryBtn, rr]} onPress={onOpenMyVersion} activeOpacity={0.88}>
              <Mic size={18} color="#FFFFFF" strokeWidth={2.3} />
              <Text style={styles.primaryText}>{rtl ? 'تکرار و ضبط با صدای خودت' : 'Record in your own voice'}</Text>
            </TouchableOpacity>
          )}
          {hasLines && renderPracticeRow(retellRecording ? (rtl ? 'توقف ضبط بازگویی' : 'Stop Retell') : (rtl ? 'بازگویی شنیده‌ها (Retell)' : 'Retell What You Heard'), retellRecording ? <Square size={15} color="#DC2626" fill="#DC2626" /> : <Mic size={17} color="#E84C22" />, onToggleRetellRecord)}
          {hasLines && hasRetellAudio && !retellRecording && renderPracticeRow(retellPlaying ? (rtl ? 'توقف صدای خودم' : 'Stop playback') : (rtl ? 'شنیدن صدای بازگویی خودم' : 'Play my Retell'), retellPlaying ? <Pause size={16} color="#0E7C5B" /> : <Play size={16} color="#0E7C5B" />, onToggleRetellPlay, true)}
          {hasScene && renderPracticeRow(rtl ? 'تمرین شادویینگ صحنه' : 'Scene Shadowing', <Layers size={17} color="#181615" />, onOpenShadowing, true)}
          {hasRoleplay && renderPracticeRow(rtl ? 'نقش‌آفرینی با هوش مصنوعی' : 'AI Roleplay', <MessageCircle size={17} color="#181615" />, onOpenRoleplay, true)}
          {hasLines && renderPracticeRow(rtl ? 'تمرین دیکته صوتی' : 'Audio Dictation', <PenLine size={17} color="#181615" />, onOpenDictation, true)}
          {hasScene && renderPracticeRow(rtl ? 'آزمایشگاه زبان' : 'Language Lab', <Sparkles size={17} color="#0E7C5B" />, onOpenLanguageLab, true)}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  wrap: { gap: 14, paddingTop: 4 },
  cover: { width: '100%', height: 196, borderRadius: 20, backgroundColor: '#EFECE6' },
  desc: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 22, color: '#3F3B37' },
  autoplayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  autoplayText: { flex: 1, fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#57534E' },
  segment: { flexDirection: 'row', backgroundColor: '#EFECE6', borderRadius: 999, padding: 4 },
  segBtn: { flex: 1, height: 38, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: '#FFFFFF' },
  segText: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#57534E' },
  segTextActive: { fontFamily: FONT_FAMILY.bold, color: '#181615' },
  section: { gap: 2 },
  vocabHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  vocabHeadTitle: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#6B6560' },
  addAllText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#B8320A' },
  hairline: { borderTopWidth: 1, borderTopColor: '#EFECE6' },
  vocabRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 14 },
  vocabTextWrap: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
  vocabWord: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615', writingDirection: 'ltr' },
  vocabMeaning: { fontFamily: FONT_FAMILY.regular, fontSize: 13, color: '#57534E' },
  addPill: { backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5, minWidth: 62, alignItems: 'center' },
  addPillDone: { backgroundColor: '#E7F0EE' },
  addPillText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#B8320A' },
  primaryBtn: { height: 50, borderRadius: 999, backgroundColor: '#E84C22', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 8 },
  primaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#FFFFFF' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowTitle: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: '#181615' },
});
