import { useCallback } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';

import { completePathItem, type PathItem, type PathWeek } from '../../api/path';
import { getSpeakingTopics } from '../../api/topicSpeaking';
import { getWritingPrompts } from '../../api/writing';
import { track } from '../../services/analytics';

const MANUAL_COMPLETE_KINDS = new Set([
  'scene',
  'weak_lines',
  'checkpoint',
  'dictation',
  'self_intro',
]);

export function usePathItemOpener(level: string, weekCount: number) {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const openItem = useCallback(
    (week: PathWeek, item: PathItem) => {
      track('path_item_opened', item.kind);
      const markOnOpen = !MANUAL_COMPLETE_KINDS.has(item.kind);
      if (markOnOpen && !item.done) {
        completePathItem(week.id, item.key).catch(() => {});
      }

      switch (item.kind) {
        case 'scene':
          navigation.navigate('Shadowing', {
            scenarioId: item.ref_id,
            returnTo: 'PathHome',
            returnParams: route.params,
          });
          break;
        case 'podcast':
          navigation.navigate('Podcast', { podcastId: item.ref_id, openedAt: Date.now() });
          break;
        case 'story':
          navigation.navigate('Story', { storyId: item.ref_id, openedAt: Date.now() });
          break;
        case 'video_clip':
          navigation.navigate('VideoClip', { clipId: item.ref_id, openedAt: Date.now() });
          break;
        case 'speaking_topic':
          getSpeakingTopics()
            .then((topics) => {
              const topic = topics.find((tp) => tp.id === item.ref_id);
              if (topic) navigation.navigate('TopicSpeaking', { topic, openedAt: Date.now() });
              else navigation.navigate('TopicList');
            })
            .catch(() => navigation.navigate('TopicList'));
          break;
        case 'writing':
          getWritingPrompts()
            .then((prompts) => {
              const prompt = prompts.find((p) => p.id === item.ref_id);
              if (prompt) navigation.navigate('Writing', { prompt, openedAt: Date.now() });
              else navigation.navigate('WritingList');
            })
            .catch(() => navigation.navigate('WritingList'));
          break;
        case 'habit_mission':
          navigation.navigate('LanguageHabit');
          break;
        case 'self_intro':
          navigation.navigate('PathSelfIntro', {
            weekId: week.id,
            itemKey: item.key,
            level,
            stage: item.key.endsWith('after') ? 'after' : 'before',
            weekPosition: week.position,
            weekCount,
            openedAt: Date.now(),
          });
          break;
        case 'leitner_review':
          navigation.navigate('Leitner');
          break;
        case 'verb':
          navigation.navigate('VerbQuiz', { verbId: item.ref_id });
          break;
        case 'idioms':
          navigation.navigate('Leitner', {
            initialTab: 'idioms',
            idiomPhrases: (item.ref_id || '').split('|').filter(Boolean),
          });
          break;
        case 'dictation':
        case 'weak_lines': {
          const sceneIds = week.sessions.flatMap((s) =>
            s.items
              .filter((i) => i.kind === 'scene' && i.ref_id)
              .map((i) => i.ref_id as string)
          );
          navigation.navigate(item.kind === 'dictation' ? 'PathDictation' : 'PathWeakLines', {
            weekId: week.id,
            itemKey: item.key,
            sceneIds,
            openedAt: Date.now(),
          });
          break;
        }
        case 'checkpoint':
          navigation.navigate('PathCheckpoint', {
            weekId: week.id,
            weekTitle: week.title_fa,
            weekPosition: week.position,
            openedAt: Date.now(),
          });
          break;
      }
    },
    [level, navigation, route.params, weekCount]
  );

  const openLeitner = useCallback(
    (week: PathWeek) => {
      track('path_item_opened', 'leitner_review');
      for (const session of week.sessions) {
        const found = session.items.find((it) => it.kind === 'leitner_review' && !it.done);
        if (found) {
          completePathItem(week.id, found.key).catch(() => {});
          break;
        }
      }
      navigation.navigate('Leitner');
    },
    [navigation]
  );

  return { openItem, openLeitner };
}

