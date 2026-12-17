import { NativeModules } from 'react-native';

const { SystemTts } = NativeModules;

/** توقف موتور TTS سیستم (اگر موجود باشد). */
export const ttsStop = () => {
  if (SystemTts && typeof SystemTts.stop === 'function') {
    SystemTts.stop().catch(() => {});
  }
};

/** پخش متن با TTS سیستم بدون منتظر ماندن برای نتیجه. */
export const ttsSpeak = (txt: string) => {
  if (SystemTts && typeof SystemTts.speak === 'function') {
    SystemTts.speak(txt).catch(() => {});
  }
};

/** اول هر صدای قبلی را قطع می‌کند و بعد متن تازه را می‌گوید. */
export const ttsStopThenSpeak = (txt: string) => {
  ttsStop();
  ttsSpeak(txt);
};

/** آیا موتور TTS سیستم برای گفتن متن در دسترس است. */
export const ttsCanSpeak = () => !!(SystemTts && typeof SystemTts.speak === 'function');

/** گفتن متن و برگرداندن Promise نتیجه (true یعنی واقعاً گفته شد). */
export const ttsSpeakAsync = (txt: string): Promise<boolean> => SystemTts.speak(txt);

