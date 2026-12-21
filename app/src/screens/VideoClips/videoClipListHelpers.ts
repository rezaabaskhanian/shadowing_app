import type { ClipLevel, VideoClipListItem } from '../../api/videoClips';
import type { VideoSeriesItem } from './VideoClipListCards';

export const episodeOrder = (a: VideoClipListItem, b: VideoClipListItem) =>
  (a.season || 0) - (b.season || 0) || (a.episode || 0) - (b.episode || 0);

/** Ensures every episode of a series shares one consistent level. */
export const normalizeSeriesLevels = (clips: VideoClipListItem[] | null): VideoClipListItem[] | null => {
  if (!clips) return null;
  const seriesLevelMap: Record<string, ClipLevel> = {};
  clips.forEach((c) => {
    if (c.source === 'movie' && c.movie_title) {
      const title = c.movie_title.trim();
      if (!seriesLevelMap[title]) seriesLevelMap[title] = c.level || 'beginner';
    }
  });
  return clips.map((c) => {
    if (c.source === 'movie' && c.movie_title) {
      const sLevel = seriesLevelMap[c.movie_title.trim()];
      if (sLevel && c.level !== sLevel) return { ...c, level: sLevel };
    }
    return c;
  });
};

export interface GroupedSeries extends VideoSeriesItem {
  clips: VideoClipListItem[];
}

export const buildSeriesList = (clips: VideoClipListItem[] | null): GroupedSeries[] => {
  const movieClips = (clips ?? []).filter((c) => c.source === 'movie' && !!c.movie_title);
  const groups: Record<string, VideoClipListItem[]> = {};
  movieClips.forEach((c) => {
    const title = c.movie_title!.trim();
    if (!groups[title]) groups[title] = [];
    groups[title].push(c);
  });
  return Object.keys(groups).map((title) => {
    const sClips = groups[title].sort(episodeOrder);
    return {
      title,
      posterUrl: sClips.find((c) => c.poster_url)?.poster_url,
      clipCount: sClips.length,
      clips: sClips,
      level: sClips[0]?.level || 'beginner',
    };
  });
};

export const buildLevelIndexMap = (clips: VideoClipListItem[] | null) => {
  const map = new Map<string, number>();
  const countByLevel: Record<string, number> = {};
  (clips ?? []).forEach((c) => {
    const lvl = c.level || 'beginner';
    map.set(c.id, countByLevel[lvl] || 0);
    countByLevel[lvl] = (countByLevel[lvl] || 0) + 1;
  });
  return map;
};

