import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLanguage } from '../../data/i18n';
import { useToast } from '../../data/ToastContext';
import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { SongHeader } from './SongHeader';
import { SongLyricsList } from './SongLyricsList';
import { SongMetaStrip } from './SongMetaStrip';
import { SongListenBar, SongSingBar } from './SongPlayerBars';
import { useSongSession } from './useSongSession';

export const SongScreen: React.FC = () => {
  const { t, language } = useLanguage();
  const toast = useToast();
  const rtl = language === 'fa';
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const s = useSongSession(route.params?.songId, route.params?.takeId);

  if (s.loadError) {
    return (
      <View style={[styles.screen, styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.muted}>{t('songLoadError')}</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <Text style={styles.link}>{t('close')}</Text>
        </TouchableOpacity>
      </View>
    );
  }
  if (!s.song) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  const { song } = s;
  const durationMs = Math.max(1, song.duration_seconds * 1000);

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
      <SongHeader
        mode={s.mode}
        disabled={s.singStep === 'recording'}
        rate={s.rate}
        rtl={rtl}
        onBack={() => navigation.goBack()}
        onSwitchMode={s.switchMode}
        onCycleRate={s.cycleRate}
        onHint={() =>
          toast.info(
            rtl
              ? 'روی کلمه‌های پنهان‌شده بزنید یا سطح حفظ را تغییر دهید'
              : 'Tap hidden words or change the hide level'
          )
        }
      />

      <SongMetaStrip
        title={song.title}
        artist={song.artist}
        coverUrl={song.cover_url}
        mode={s.mode}
        hasInstrumental={Boolean(song.instrumental_url)}
        showAllFa={s.showAllFa}
        memorize={s.memorize}
        rtl={rtl}
        onToggleAllFa={() => s.setShowAllFa((v) => !v)}
        onChangeMemorize={s.setMemorize}
      />

      {s.micDenied && (
        <Text style={[styles.micError, rtl && styles.textRight]}>{t('songNoMic')}</Text>
      )}

      <ScrollView
        ref={s.scrollRef}
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={() => { s.followRef.current = false; }}
        onScroll={(e) => { s.scrollY.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={64}
        onLayout={(e) => { s.viewH.current = e.nativeEvent.layout.height; }}
      >
        <SongLyricsList
          songId={song.id}
          lines={s.lines}
          mode={s.mode}
          activeIdx={s.activeIdx}
          upcomingIdx={s.upcomingIdx}
          longestLine={s.longestLine}
          memorize={s.memorize}
          showAllFa={s.mode === 'listen' && s.showAllFa}
          shownFa={s.shownFa}
          positionSV={s.positionSV}
          rtl={rtl}
          onPlayFrom={s.playFrom}
          onToggleFa={s.toggleFa}
          onLineLayout={(idx, y) => { s.lineY.current[idx] = y; }}
          onContainerLayout={(y) => { s.pageY.current = y; }}
        />
      </ScrollView>

      {s.mode === 'listen' ? (
        <SongListenBar
          playing={s.playing}
          positionMs={s.positionMs}
          durationSec={song.duration_seconds}
          bottomInset={insets.bottom}
          onTrackLayout={s.setTrackWidth}
          onSeekFraction={(x) => s.seekToMs((x / s.trackWidth) * durationMs)}
          onPrev={s.prevLine}
          onBack10={() => s.seekToMs(s.positionMs - 10000)}
          onTogglePlay={s.togglePlay}
          onFwd10={() => s.seekToMs(s.positionMs + 10000)}
          onNext={s.nextLine}
        />
      ) : (
        <SongSingBar
          singStep={s.singStep}
          hasInstrumental={Boolean(song.instrumental_url)}
          starting={s.starting}
          positionMs={s.positionMs}
          durationSec={song.duration_seconds}
          exporting={s.exporting}
          exportedTo={s.exportedTo}
          bottomInset={insets.bottom}
          rtl={rtl}
          onStart={s.startSinging}
          onStop={s.stopRecording}
          onReplay={s.replayMine}
          onStopReplay={s.stopReplay}
          onExport={s.saveToPhone}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAF8F5' },
  center: { alignItems: 'center', justifyContent: 'center', gap: 10 },
  muted: { fontFamily: FONT_FAMILY.medium, fontSize: 14, color: '#6B6560' },
  link: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: COLORS.primary },
  micError: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#DC2626', paddingHorizontal: 18, paddingTop: 8 },
  textRight: { textAlign: 'right' },
});
