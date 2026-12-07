import { NotificationItem, ReminderTime } from '../data/NotificationContext';
import { translate } from '../data/i18n';
import { getDeviceLanguage } from '../utils/deviceLanguage';

// پیشوند شناسه‌ی نوتیفیکیشن‌های یادآوری روزانه. هر ساعت یک trigger جدا دارد و
// با همین پیشوند شناخته می‌شود تا موقع به‌روزرسانی فقط همین‌ها لغو شوند و
// نوتیفیکیشن‌های دیگر (مثل بنر محتوایی) دست‌نخورده بمانند.
const REMINDER_ID_PREFIX = 'daily-reminder-';

const GOAL_DAILY_SENTENCES: Record<string, { en: string; fa: string }[]> = {
  Migration: [
    { en: 'I just moved here and I am still getting settled in.', fa: 'تازه به اینجا نقل‌مکان کردم و هنوز دارم جا می‌افتم.' },
    { en: 'Could you help me fill out this registration form?', fa: 'ممکنه در پر کردن این فرم ثبت‌نام کمکم کنید؟' },
    { en: 'What documents do I need to open a bank account?', fa: 'برای باز کردن حساب بانکی چه مدارکی لازم دارم؟' },
  ],
  Travel: [
    { en: 'Excuse me, could you tell me how to get to the station?', fa: 'ببخشید، میشه بگید چطور برم ایستگاه؟' },
    { en: 'I would like to check in, please. Here is my passport.', fa: 'لطفاً می‌خوام پذیرش بشم. این هم پاسپورتم.' },
    { en: 'How long does it take to get to the city center?', fa: 'چقدر طول می‌کشه تا مرکز شهر؟' },
  ],
  Work: [
    { en: 'Let me double-check the schedule and get back to you.', fa: 'بذارید برنامه رو دوباره چک کنم و بهتون خبر بدم.' },
    { en: 'Could you walk me through the main goals for today?', fa: 'میشه اهداف اصلی امروز رو برام توضیح بدید؟' },
    { en: 'I would love to share a quick update with the team.', fa: 'دوست دارم یه گزارش کوتاه با تیم به اشتراک بذارم.' },
  ],
  'Daily Life': [
    { en: 'Could I have a medium iced latte with oat milk, please?', fa: 'لطفاً یک لاته سرد متوسط با شیر جو دو سر بدید.' },
    { en: 'How much is this altogether? Can I pay by card?', fa: 'جمعش چقدر میشه؟ می‌تونم با کارت پرداخت کنم؟' },
    { en: 'It was really nice catching up with you today!', fa: 'خیلی خوشحال شدم امروز دوباره همو دیدیم!' },
  ],
  Study: [
    { en: 'Could you explain that concept one more time, please?', fa: 'ممکنه این مفهوم رو یک بار دیگه توضیح بدید؟' },
    { en: 'When is the deadline for our next assignment?', fa: 'مهلت تحویل تکلیف بعدی کی هست؟' },
    { en: 'I am looking for a quiet study space on campus.', fa: 'دنبال یک جای آروم برای مطالعه توی دانشگاه می‌گردم.' },
  ],
  default: [
    { en: 'Take 60 seconds today: speak one sentence out loud!', fa: 'فقط ۶۰ ثانیه وقت بذار و همین یک جمله رو با صدای بلند بگو!' },
    { en: 'Could you say that again a little more slowly?', fa: 'ممکنه یه کم آهسته‌تر دوباره بگید؟' },
    { en: 'I am practicing speaking English every single day.', fa: 'من هر روز صحبت‌کردن به انگلیسی رو تمرین می‌کنم.' },
  ],
};

function pickDailySentence(goal?: string): { en: string; fa: string } {
  const bank = (goal && GOAL_DAILY_SENTENCES[goal]) || GOAL_DAILY_SENTENCES.default;
  const dayOfYear = Math.floor(Date.now() / 86400000);
  return bank[dayOfYear % bank.length];
}

let notifeeModule: any = null;
try {
  notifeeModule = require('@notifee/react-native').default;
} catch (e) {
  // Notifee package will be loaded when installed
  notifeeModule = null;
}

export class NativeNotificationService {
  /**
   * Request system notification permission from OS
   */
  static async requestPermission(): Promise<boolean> {
    if (!notifeeModule) return false;
    try {
      const settings = await notifeeModule.requestPermission();
      return settings.authorizationStatus >= 1;
    } catch (err) {
      console.warn('[NativeNotificationService] Permission error:', err);
      return false;
    }
  }

  /**
   * Display a local system notification banner on the device
   */
  static async displayNotification(item: NotificationItem): Promise<void> {
    if (!notifeeModule) {
      console.log('[NativeNotificationService] (Fallback Mode) Displaying notification:', item.title);
      return;
    }

    try {
      // Create channel for Android
      const channelId = await notifeeModule.createChannel({
        id: 'shadowtalk_channel',
        name: 'LingoFlow Practice & Reminders',
        importance: 4, // High importance for system banners
        sound: 'default',
      });

      // Display system notification
      await notifeeModule.displayNotification({
        title: item.title,
        body: item.translation ? `${item.body}\n${item.translation}` : item.body,
        android: {
          channelId,
          smallIcon: 'ic_launcher',
          color: '#E8572F',
          pressAction: {
            id: 'default',
          },
        },
        ios: {
          sound: 'default',
        },
      });
    } catch (err) {
      console.warn('[NativeNotificationService] displayNotification failed:', err);
    }
  }

  /**
   * Schedule daily study reminders at every time the user picked.
   *
   * متن نوتیف با زبانِ دستگاه ساخته می‌شود (فارسی → فارسی، بقیه → انگلیسی)،
   * نه با زبان انتخابی داخل اپ. یادآوری فقط همین‌جا (روی خود گوشی) زمان‌بندی
   * می‌شود؛ سرور دیگر پوش یادآوری نمی‌فرستد، برای همین دیگر دو نوتیف تکراری
   * با دو زبان مختلف نمی‌آید.
   */
  static async scheduleDailyReminders(times: ReminderTime[], learningGoal?: string): Promise<void> {
    if (!notifeeModule) {
      console.log('[NativeNotificationService] Daily reminders set for', times.join(', '));
      return;
    }

    try {
      await this.cancelDailyReminders();
      if (times.length === 0) return;

      const lang = getDeviceLanguage();
      const sentence = pickDailySentence(learningGoal);
      const title =
        lang === 'fa'
          ? '⏱️ تمرین ۱ دقیقه‌ای امروز (جمله روز)'
          : translate(lang, 'notifDailyReminderTitle');
      const body =
        lang === 'fa'
          ? `«${sentence.en}» — ${sentence.fa}`
          : `${sentence.en}`;

      const channelId = await notifeeModule.createChannel({
        id: 'shadowtalk_reminders',
        name: 'Daily Study Reminders',
        importance: 4,
      });

      for (const time of times) {
        const timestamp = nextOccurrence(time);
        if (timestamp === null) continue;

        await notifeeModule.createTriggerNotification(
          {
            id: REMINDER_ID_PREFIX + time,
            title,
            body,
            data: { screen: 'LanguageLab' },
            android: {
              channelId,
              smallIcon: 'ic_launcher',
              color: '#E8572F',
              pressAction: { id: 'default' },
            },
            ios: { sound: 'default' },
          },
          {
            type: 0, // Timestamp trigger
            timestamp,
            repeatFrequency: 1, // Daily repeat
          }
        );
      }
    } catch (err) {
      console.warn('[NativeNotificationService] scheduleDailyReminders failed:', err);
    }
  }

  /** باز کردن مستقیم صفحه‌ی تمرین وقتی کاربر روی نوتیفیکیشن روزانه تپ می‌کند. */
  static subscribeNotificationTaps(onOpenScreen: (screen: string) => void): () => void {
    if (!notifeeModule) return () => {};

    notifeeModule
      .getInitialNotification()
      .then((initial: any) => {
        const screen = initial?.notification?.data?.screen;
        if (typeof screen === 'string' && screen) {
          onOpenScreen(screen);
        }
      })
      .catch(() => {});

    try {
      const unsubscribe = notifeeModule.onForegroundEvent(({ type, detail }: any) => {
        if (type === 1) {
          const screen = detail?.notification?.data?.screen;
          if (typeof screen === 'string' && screen) {
            onOpenScreen(screen);
          }
        }
      });
      return typeof unsubscribe === 'function' ? unsubscribe : () => {};
    } catch {
      return () => {};
    }
  }

  /** لغو همه‌ی یادآوری‌های روزانه (بدون دست‌زدن به بقیه‌ی نوتیفیکیشن‌ها). */
  static async cancelDailyReminders(): Promise<void> {
    if (!notifeeModule) return;

    try {
      const triggerIds: string[] = (await notifeeModule.getTriggerNotificationIds()) || [];
      const reminderIds = triggerIds.filter((id) => id.startsWith(REMINDER_ID_PREFIX));
      if (reminderIds.length > 0) {
        await notifeeModule.cancelTriggerNotifications(reminderIds);
      }
    } catch (err) {
      console.warn('[NativeNotificationService] cancelDailyReminders failed:', err);
    }
  }
}

/**
 * nextOccurrence نزدیک‌ترین زمانِ آینده برای یک ساعت "HH:MM" را برمی‌گرداند؛
 * اگر آن ساعتِ امروز گذشته باشد، فردا در نظر گرفته می‌شود. ورودی نامعتبر
 * null می‌دهد تا یک ساعتِ خراب باعث خطای زمان‌بندی بقیه نشود.
 */
function nextOccurrence(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;

  const hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  if (hours > 23 || minutes > 59) return null;

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  if (date.getTime() <= Date.now()) {
    date.setDate(date.getDate() + 1);
  }
  return date.getTime();
}
