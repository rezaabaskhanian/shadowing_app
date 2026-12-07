import AsyncStorage from '@react-native-async-storage/async-storage';
import * as RNFS from '@dr.pogodin/react-native-fs';

const LISTENED_KEY = '@podcast_listened_ids_v1';

const CACHE_DIR = `${RNFS.CachesDirectoryPath}/podcasts`;
const inflight = new Set<string>();

function getLocalPath(podcastId: string, remoteUrl: string): string {
  const extMatch = remoteUrl.split('?')[0].match(/\.(mp3|m4a|wav|ogg|aac)$/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'mp3';
  return `${CACHE_DIR}/${podcastId}.${ext}`;
}

/**
 * اگر فایل صوتی پادکست قبلاً روی دستگاه کش شده باشد، مسیر لوکال (file://) را برمی‌گرداند؛
 * در غیر این صورت لینک ریموت را برمی‌گرداند و همزمان در پس‌زمینه دانلود و کش می‌کند.
 */
export async function resolvePodcastAudioUrl(podcastId: string, remoteUrl: string): Promise<string> {
  if (!podcastId || !remoteUrl) return remoteUrl;
  const localPath = getLocalPath(podcastId, remoteUrl);
  try {
    if (await RNFS.exists(localPath)) {
      const stat = await RNFS.stat(localPath);
      if (Number(stat.size) > 1024) {
        return `file://${localPath}`;
      }
    }
  } catch {
    // fallback to remoteUrl
  }

  if (!inflight.has(podcastId)) {
    inflight.add(podcastId);
    RNFS.mkdir(CACHE_DIR)
      .then(() => {
        const job = RNFS.downloadFile({
          fromUrl: remoteUrl,
          toFile: localPath,
          background: true,
        });
        return job.promise;
      })
      .catch(() => {
        RNFS.unlink(localPath).catch(() => {});
      })
      .finally(() => {
        inflight.delete(podcastId);
      });
  }

  return remoteUrl;
}

/** لیست شناسه‌های پادکست‌هایی که فایل صوتی آن‌ها روی دستگاه کش شده است. */
export async function listCachedPodcastIds(): Promise<Set<string>> {
  const ids = new Set<string>();
  try {
    const exists = await RNFS.exists(CACHE_DIR);
    if (!exists) return ids;
    const entries = await RNFS.readDir(CACHE_DIR);
    for (const entry of entries) {
      if (entry.isFile() && Number(entry.size) > 1024) {
        const name = entry.name.replace(/\.(mp3|m4a|wav|ogg|aac)$/i, '');
        if (name) ids.add(name);
      }
    }
  } catch {
    // ignore
  }
  return ids;
}

/** حجم کل فایل‌های صوتی کش‌شده به مگابایت. */
export async function getPodcastCacheSizeMB(): Promise<number> {
  try {
    const exists = await RNFS.exists(CACHE_DIR);
    if (!exists) return 0;
    const entries = await RNFS.readDir(CACHE_DIR);
    const totalBytes = entries.reduce((sum, e) => sum + (e.isFile() ? Number(e.size || 0) : 0), 0);
    return Math.round((totalBytes / (1024 * 1024)) * 10) / 10;
  } catch {
    return 0;
  }
}

/** حذف فایل کش‌شده یک پادکست برای آزادسازی فضا. */
export async function removeCachedPodcast(podcastId: string): Promise<void> {
  try {
    const exists = await RNFS.exists(CACHE_DIR);
    if (!exists) return;
    const entries = await RNFS.readDir(CACHE_DIR);
    for (const entry of entries) {
      if (entry.isFile() && entry.name.startsWith(`${podcastId}.`)) {
        await RNFS.unlink(entry.path).catch(() => {});
      }
    }
  } catch {
    // ignore
  }
}

/** لیست شناسه‌های پادکست‌هایی که کاربر تا پایان گوش داده است. */
export async function getListenedPodcastIds(): Promise<Set<string>> {
  try {
    const raw = await AsyncStorage.getItem(LISTENED_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

/** ثبت یک پادکست به عنوان «شنیده‌شده». */
export async function markPodcastListened(podcastId: string): Promise<void> {
  if (!podcastId) return;
  try {
    const set = await getListenedPodcastIds();
    if (set.has(podcastId)) return;
    set.add(podcastId);
    await AsyncStorage.setItem(LISTENED_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
}

