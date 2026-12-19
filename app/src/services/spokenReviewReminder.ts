import { getDeviceLanguage } from '../utils/deviceLanguage';

const SPOKEN_SRS_PREFIX = 'spoken-srs-reminder-';
const SPOKEN_SRS_ID = `${SPOKEN_SRS_PREFIX}next`;

const toFa = (n: number | string) =>
  String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

let notifeeModule: any = null;
try {
  notifeeModule = require('@notifee/react-native').default;
} catch {
  notifeeModule = null;
}

function targetEveningTimestamp(nextReviewAtMs: number): number {
  const date = new Date(nextReviewAtMs);
  date.setHours(19, 0, 0, 0);
  if (date.getTime() <= Date.now() + 60_000) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(19, 0, 0, 0);
    return tomorrow.getTime();
  }
  return date.getTime();
}

export async function cancelSpokenReviewReminders(): Promise<void> {
  if (!notifeeModule) return;
  try {
    const triggerIds: string[] = (await notifeeModule.getTriggerNotificationIds()) || [];
    const ours = triggerIds.filter((id) => id.startsWith(SPOKEN_SRS_PREFIX));
    if (ours.length > 0) {
      await notifeeModule.cancelTriggerNotifications(ours);
    }
  } catch {
    // ignore reminder cancel failures
  }
}

export async function scheduleNextSpokenReviewReminder(
  nextReviewAtMs: number,
  count: number
): Promise<void> {
  if (!notifeeModule) return;
  await cancelSpokenReviewReminders();
  if (count <= 0 || !nextReviewAtMs) return;

  try {
    const lang = getDeviceLanguage();
    const title =
      lang === 'fa'
        ? 'مرور ۲ دقیقه‌ای گفتاری آماده است'
        : '2-min spoken review ready';
    const body =
      lang === 'fa'
        ? `تثبیت ${toFa(count)} جمله از درس‌های اخیر (مرور با فاصله)`
        : `Review ${count} key sentences from your recent lessons.`;

    const channelId = await notifeeModule.createChannel({
      id: 'shadowtalk_reminders',
      name: 'Daily Study Reminders',
      importance: 4,
    });

    await notifeeModule.createTriggerNotification(
      {
        id: SPOKEN_SRS_ID,
        title,
        body,
        data: { screen: 'Home' },
        android: {
          channelId,
          smallIcon: 'ic_launcher',
          color: '#F24E1E',
          pressAction: { id: 'default' },
        },
        ios: { sound: 'default' },
      },
      {
        type: 0,
        timestamp: targetEveningTimestamp(nextReviewAtMs),
      }
    );
  } catch {
    // ignore local trigger scheduling failures
  }
}

