import React from 'react';
import { View } from 'react-native';
import type { CombinedChallengeState } from '../../data/spokenSrs';
import type { WeeklySpeakingStats } from '../../data/spokenVolume';
import { SpokenReviewModal } from '../../screens/SceneScreen/shadowing/SpokenReviewModal';
import { HomeExploreCard } from './HomeExploreCard';
import { HomeHeader } from './HomeHeader';
import { HomeHeroBanner } from './HomeHeroBanner';
import { HomeLearningProgressCard } from './HomeLearningProgressCard';
import { HomeRecommendedShelf, type RecommendedSceneItem } from './HomeRecommendedShelf';
import { HomeSpeakingVolumeCard } from './HomeSpeakingVolumeCard';
import { HomeRetestNoticeCard } from './HomeVerbNoticeCard';
import { useHomeAutopilot } from './useHomeAutopilot';

interface HomeMainFeedProps {
  rtl: boolean;
  streak: number;
  weeklyStats?: WeeklySpeakingStats | null;
  pathLabel?: string;
  onOpenPath?: () => void;
  onOpenStreakInfo: () => void;
  onOpenDrawer?: () => void;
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
  onOpenPodcasts?: () => void;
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
  showRetestNotice,
  onStartRetest,
  onDismissRetest,
  showExploreLibrary,
  onOpenStories,
  onOpenVideos,
  onOpenSongs,
  onOpenFourThousandWords,
  onOpenPodcasts,
}) => {
  const autopilot = useHomeAutopilot({
    rtl,
    defaultHero: {
      title: heroTitle,
      description: heroDescription,
      pathBadge: heroPathBadge,
      minutes: heroMinutes,
      ctaText: heroCtaText,
      progressPercent: heroProgressPercent,
    },
    onContinueDefault: onContinueHero,
    onStartCombinedChallenge,
  });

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

      <HomeLearningProgressCard
        pathLabel={pathLabel}
        progressPercent={autopilot.heroProgressPercent}
        onPress={onOpenPath}
        rtl={rtl}
      />

      <HomeHeroBanner
        onContinue={autopilot.onPrimaryPress}
        ctaText={autopilot.heroCtaText}
        heroImageUri={heroImageUri}
        sceneTitle={autopilot.heroTitle}
        sceneDescription={autopilot.heroDescription}
        pathBadge={autopilot.heroPathBadge}
        progressPercent={autopilot.heroProgressPercent}
        remainingMinutes={autopilot.heroMinutes}
        rtl={rtl}
      />

      {/* <HomeSpeakingVolumeCard stats={weeklyStats} rtl={rtl} /> */}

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
          onOpenPodcasts={onOpenPodcasts}
          onOpenAll={onOpenDrawer || onOpenFourThousandWords}
          rtl={rtl}
        />
      )}

      <SpokenReviewModal
        visible={autopilot.reviewOpen}
        items={autopilot.reviewItems}
        rtl={rtl}
        onClose={autopilot.closeReview}
        onContinueAfterDone={autopilot.completeWarmupAndContinue}
      />
    </View>
  );
};
