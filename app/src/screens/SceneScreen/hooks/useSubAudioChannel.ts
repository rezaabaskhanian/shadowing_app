import { useCallback, useRef, useState } from 'react';
import type { SubAudioCmd } from '../sceneConstants';

/**
 * یک کانال صوتیِ فرعی (درس گفتاری، ورود به صحنه، دریل الگو) که از همان
 * AudioPlayer اصلی استفاده می‌کند: آدرس صدا + دستور + nonce + هندلرهای
 * ثبت‌شده‌ی کامپوننت مصرف‌کننده.
 */
export function useSubAudioChannel<H>() {
  const [uri, setUri] = useState<string | null>(null);
  const [cmd, setCmd] = useState<SubAudioCmd>('none');
  const [nonce, setNonce] = useState(0);
  const handlersRef = useRef<H | null>(null);

  const register = useCallback((h: H | null) => {
    handlersRef.current = h;
  }, []);

  /** فرستادن یک دستور تازه به پلیر (nonce بالا می‌رود تا حتماً اجرا شود). */
  const send = useCallback((c: SubAudioCmd) => {
    setCmd(c);
    setNonce((n) => n + 1);
  }, []);

  const playUri = useCallback(
    (u: string) => {
      setUri(u);
      send('play_original');
    },
    [send]
  );

  const startRecord = useCallback(() => send('start_record'), [send]);
  const stopRecord = useCallback(() => send('stop_record'), [send]);

  return { uri, setUri, cmd, setCmd, nonce, handlersRef, register, playUri, startRecord, stopRecord };
}
