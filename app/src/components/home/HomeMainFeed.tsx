import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { CombinedChallengeState, SpokenSrsItem } from '../../data/spokenSrs';
import type { WeeklySpeakingStats } from '../../data/spokenVolume';
import { SpokenRetentionBanner } from '../../screens/SceneScreen/intro/SpokenRetentionBanner';
import { SpokenReviewModal } from '../../screens/SceneScreen/shadowing/SpokenReviewModal';
import { HomeExploreCard } from './HomeExploreCard';
import { HomeHeader } from './HomeHeader';
import { HomeHeroBanner } from './HomeHeroBanner';
import { HomeRecommendedShelf, type RecommendedSceneItem } from './HomeRecommendedShelf';
import { HomeSpeakingVolumeCard } from './HomeSpeakingVolumeCard';
import { HomeRetestNoticeCard } from './HomeVerbNoticeCard';

interface HomeMainFeedProps {
  rtl: boolean;
  streak: number;
  weeklyStats?: WeeklySpeakingStats | null;
  pathLabel?: string;
  onOpenPath?: () => void;
  onOpenStreakInfo: () => void;
  onOpenDrawer: () => void;
  heroImageUri?: any;
  heroTitle?: string;
  heroDescription?: string;
  heroPathBadge?: string;
  heroProgressPercent: number;
  heroMinutes: number;
  heroCtaText: string;
  onContinueHero: () => void;
  recommendedScenes: RecommendedSceneItem[];
  onOpenScene: (scene: RecommendedSceneItem) => void;
  onViewAllScenes: () => void;
  onStartCombinedChallenge: (challenge: CombinedChallengeState) => void;
  onOpenPaywall: () => void;
  onOpenTokenTopup: () => void;
  showRetestNotice: boolean;
  onStartRetest: () => void;
  onDismissRetest: () => void;
  showExploreLibrary: boolean;
  onOpenStories: () => void;
  onOpenVideos: () => void;
  onOpenSongs: () => void;
  onOpenFourThousandWords: () => void;
}

export const HomeMainFeed: React.FC<HomeMainFeedProps> = ({
  rtl,
  streak,
  weeklyStats = null,
  pathLabel,
  onOpenPath,
  onOpenStreakInfo,
  onOpenDrawer,
  heroImageUri,
  heroTitle,
  heroDescription,
  heroPathBadge,
  heroProgressPercent,
  heroMinutes,
  heroCtaText,
  onContinueHero,
  recommendedScenes,
  onOpenScene,
  onViewAllScenes,
  onStartCombinedChallenge,
  onOpenPaywall,
  onOpenTokenTopup,
  showRetestNotice,
  onStartRetest,
  onDismissRetest,
  showExploreLibrary,
  onOpenStories,
  onOpenVideos,
  onOpenSongs,
  onOpenFourThousandWords,
}) => {
  const [reviewItems, setReviewItems] = useState<SpokenSrsItem[]>([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [retentionRefresh, setRetentionRefresh] = useState(0);

  return (
    <View>
      <HomeHeader
        streak={streak}
        pathLabel={pathLabel}
        onOpenPath={onOpenPath}
        onOpenStreakInfo={onOpenStreakInfo}
        onOpenDrawer={onOpenDrawer}
        rtl={rtl}
      />

      <HomeHeroBanner
        onContinue={onContinueHero}
        ctaText={heroCtaText}
        heroImageUri={heroImageUri}
        sceneTitle={heroTitle}
        sceneDescription={heroDescription}
        pathBadge={heroPathBadge}
        progressPercent={heroProgressPercent}
        remainingMinutes={heroMinutes}
        rtl={rtl}
      />

      <HomeSpeakingVolumeCard stats={weeklyStats} rtl={rtl} />

      <View style={styles.retentionWrap}>
        <SpokenRetentionBanner
          rtl={rtl}
          refreshKey={retentionRefresh}
          onStartReview={(items) => {
            setReviewItems(items);
            setReviewOpen(true);
          }}
          onStartCombinedChallenge={onStartCombinedChallenge}
          onOpenPaywall={onOpenPaywall}
          onOpenTokenTopup={onOpenTokenTopup}
        />
      </View>

      {recommendedScenes.length > 0 && (
        <HomeRecommendedShelf
          title={rtl ? 'صحنه‌های پیشنهادی' : 'Recommended scenes'}
          scenes={recommendedScenes}
          onOpenScene={onOpenScene}
          onViewAll={onViewAllScenes}
          rtl={rtl}
        />
      )}

      {showRetestNotice && (
        <HomeRetestNoticeCard
          onPress={onStartRetest}
          onDismiss={onDismissRetest}
          rtl={rtl}
        />
      )}

      {showExploreLibrary && (
        <HomeExploreCard
          onOpenStories={onOpenStories}
          onOpenVideos={onOpenVideos}
          onOpenSongs={onOpenSongs}
          onOpenFourThousandWords={onOpenFourThousandWords}
          onOpenAll={onOpenDrawer}
          rtl={rtl}
        />
      )}

      <SpokenReviewModal
        visible={reviewOpen}
        items={reviewItems}
        rtl={rtl}
        onClose={() => {
          setReviewOpen(false);
          setRetentionRefresh((n) => n + 1);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  retentionWrap: {
    paddingHorizontal: 18,
  },
});

