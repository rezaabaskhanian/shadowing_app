"""
سرویس تشخیص گفتار (STT) برای نمره‌دهی تلفظ.

این سرویس یک سایدکار کوچک کنار بک‌اند Go است: فایل صوتی می‌گیرد و متن
تشخیص‌داده‌شده را به همراه زمان‌بندی و «احتمال» هر کلمه برمی‌گرداند.

چرا faster-whisper؟ چون علاوه بر متن، برای هر کلمه یک `probability` می‌دهد که
معیار خوبی برای «چقدر واضح ادا شده» است — همان چیزی که برای قرمز کردن
کلمه‌های ضعیف در مرحله‌ی Compare لازم داریم، بدون نیاز به سرویس ابری.
"""

import os
import struct
import tempfile
import threading
import wave

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from faster_whisper import WhisperModel

MODEL_SIZE = os.getenv("WHISPER_MODEL", "base.en")
DEVICE = os.getenv("WHISPER_DEVICE", "cpu")
COMPUTE_TYPE = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
CPU_THREADS = int(os.getenv("WHISPER_CPU_THREADS", str(max(2, os.cpu_count() or 2))))

app = FastAPI(title="Shadowing STT")

# مدل یک بار موقع بالا آمدن لود می‌شود؛ استفاده از تمام هسته‌های CPU برای سرعت بیشتر.
model = WhisperModel(MODEL_SIZE, device=DEVICE, compute_type=COMPUTE_TYPE, cpu_threads=CPU_THREADS)


def _warmup_model():
    """یک فایل سکوت ۰.۳ ثانیه‌ای را موقع بالا آمدن اجرا می‌کند تا کرنل‌های CTranslate2 و VAD
    از قبل گرم شوند و اولین کاربر هیچ تاخیر اولیه نبیند."""
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
            tmp_path = tmp.name
        with wave.open(tmp_path, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(16000)
            wf.writeframes(struct.pack("<" + "h" * 4800, *([0] * 4800)))
        segs, _ = model.transcribe(tmp_path, language="en", beam_size=1, vad_filter=True)
        for _ in segs:
            pass
    except Exception:
        pass
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.unlink(tmp_path)


_warmup_model()

# روی CPU کمِ VPS اجرای همزمانِ چند تشخیص فقط همه را کندتر می‌کند؛ درخواست‌ها
# یکی‌یکی از این قفل رد می‌شوند و بقیه در صف می‌مانند.
_transcribe_lock = threading.Lock()


@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL_SIZE}


# عمداً def (نه async def): تشخیص گفتار کارِ سنگینِ sync است و داخل async def
# event loop را قفل می‌کرد — حتی /health تا پایانِ تشخیص جواب نمی‌داد. با def،
# FastAPI آن را در threadpool اجرا می‌کند و loop آزاد می‌ماند.
@app.post("/transcribe")
def transcribe(
    audio: UploadFile = File(...),
    # متن مرجع پذیرفته می‌شود ولی عمداً به مدل داده نمی‌شود.
    #
    # امتحانش کردیم: دادن متن هدف به‌عنوان initial_prompt باعث می‌شود مدل
    # کلمه‌هایی را که کاربر اصلاً نگفته «بازسازی» کند. روی نمونه‌ای که کلمه‌ی
    # cup در آن حذف شده بود، با prompt خروجی «...a cup of coffee...» می‌شد و
    # با prompt خالی «...a coffee...» — یعنی prompt دقیقاً همان خطایی را
    # پنهان می‌کرد که قرار بود پیدایش کنیم.
    #
    # فیلد نگه داشته شده تا کلاینت Go تغییر نکند و اگر روزی برای واژگان خاص
    # (اسم مکان/برند) لازم شد، جای امنی برای اضافه کردنش باشد.
    target_text: str = Form(""),
    language: str = Form("en"),
    # فقط نمره‌دهی تلفظ (Compare) به زمان‌بندی و احتمالِ هر کلمه نیاز دارد. برای
    # رونویسیِ خام (توضیح آزاد، گفتگو با AI) خاموشش می‌کنیم تا سریع‌تر شود.
    word_timestamps: bool = Form(True),
    # beam_size=2 روی CPU حدود ۲ تا ۳ برابر سریع‌تر از ۵ است و دقت نمره‌دهی را هم حفظ می‌کند.
    beam_size: int = Form(2),
):
    data = audio.file.read()
    if not data:
        raise HTTPException(status_code=400, detail="empty audio")

    suffix = os.path.splitext(audio.filename or "")[1] or ".wav"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(data)
        tmp_path = tmp.name

    try:
        # segments یک generator است و تشخیصِ واقعی موقعِ پیمایشش انجام می‌شود،
        # پس پیمایش هم باید داخلِ قفل باشد، نه فقط صدا زدنِ transcribe.
        with _transcribe_lock:
            segments, info = model.transcribe(
                tmp_path,
                language=language or None,
                word_timestamps=word_timestamps,
                vad_filter=True,
                condition_on_previous_text=False,
                beam_size=max(1, min(beam_size, 10)),
            )

            words = []
            text_parts = []
            for segment in segments:
                text_parts.append(segment.text)
                for word in segment.words or []:
                    words.append(
                        {
                            "word": word.word.strip(),
                            "start": round(word.start, 3),
                            "end": round(word.end, 3),
                            "probability": round(word.probability, 4),
                        }
                    )

        return {
            "text": "".join(text_parts).strip(),
            "words": words,
            "language": info.language,
            "duration": round(info.duration, 3),
        }
    finally:
        os.unlink(tmp_path)
