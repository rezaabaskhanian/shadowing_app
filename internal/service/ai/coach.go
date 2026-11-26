package aiservice

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"shadowing-backend/internal/pkg/richerror"
)

// CoachContextInput خلاصه‌ی فشرده‌ی وضعیت کاربر در دیتابیس برای مربی هوشمند است.
type CoachContextInput struct {
	Nickname           string  `json:"nickname,omitempty"`
	Level              string  `json:"level"`
	LearningGoal       string  `json:"learning_goal,omitempty"`
	DueLeitnerCount    int     `json:"due_leitner_count"`
	CompletedDialogues int     `json:"completed_dialogues"`
	AvgScore           float64 `json:"avg_score"`
	WeakSentence       string  `json:"weak_sentence,omitempty"`
	NextSceneID        string  `json:"next_scene_id,omitempty"`
	NextSceneTitle     string  `json:"next_scene_title,omitempty"`
}

// CoachAction یک دکمه‌ی اقدام مستقیم است که اپ می‌تواند کاربر را مستقیماً به آن ببرد.
type CoachAction struct {
	Type     string `json:"type"`               // open_scene | open_leitner | open_curriculum | open_custom_scene | open_roleplay | open_podcasts | open_4000_words
	Label    string `json:"label"`              // متن کوتاه فارسی دکمه
	TargetID string `json:"target_id,omitempty"` // مثلاً شناسه‌ی صحنه
	Prompt   string `json:"prompt,omitempty"`    // موضوع پیشنهادی برای سناریوی اختصاصی
}

// CoachAdviceResult پاسخ ساختاریافته‌ی مربی هوشمند برای نمایش در اپ.
type CoachAdviceResult struct {
	ReplyFa string        `json:"reply_fa"`
	Actions []CoachAction `json:"actions"`
}

const coachSystemPrompt = `تو «مربی هوشمند مسیر یادگیری» در اپلیکیشن آموزش مکالمه انگلیسی LingoFlow هستی.
وظیفه‌ی تو: با توجه به وضعیت واقعی کاربر (سطح، تعداد لغات سررسید لایتنر، نمره میانگین، جمله ضعیف اخیر، هدف یادگیری و صحنه پیشنهادی بعدی) و پیام کاربر، یک راهنمایی کوتاه، صمیمی، انگیزه‌بخش و کاملاً عملی به فارسی بدهی و ۱ تا ۲ دکمه اقدام مستقیم پیشنهاد کنی.

قوانین مهم:
1. پاسخ (reply_fa) حتماً فارسی روان، کوتاه (حداکثر ۲ تا ۳ جمله) و بدون اصطلاحات پیچیده فنی باشد (به جای «شادوئینگ» بگو «تمرین مکالمه» یا «تکرار همزمان»).
2. فقط از این action type ها استفاده کن:
   - "open_scene": باز کردن مستقیم صحنه بعدی (حتماً target_id را از next_scene_id پر کن اگر خالی نیست)
   - "open_leitner": باز کردن جعبه لایتنر برای مرور لغات
   - "open_curriculum": باز کردن نقشه مکالمات
   - "open_custom_scene": اگر کاربر موقعیت خاصی مثل مصاحبه، سفر، جلسه کاری یا موضوع جدید خواست؛ در فیلد prompt یک موضوع انگلیسی کوتاه برای ساخت سناریو بنویس
   - "open_roleplay": شروع گفتگوی آزاد نقش‌آفرینی با هوش مصنوعی
   - "open_podcasts": گوش دادن به پادکست‌های آموزشی
   - "open_4000_words": تمرین دوره ۴۰۰۰ واژه ضروری

خروجی را دقیقاً فقط به صورت JSON معتبر برگردان:
{"reply_fa": "...", "actions": [{"type": "...", "label": "...", "target_id": "...", "prompt": "..."}]}`

// CoachEnabled مشخص می‌کند آیا OpenRouter (برای Hermes) یا ارائه‌دهنده‌ی فعال تنظیم شده است.
func (s Service) CoachEnabled() bool {
	return (s.openrouter != nil && s.openrouter.enabled()) || s.Enabled()
}

// CoachAdvise پیام کاربر + کانتکست زنده‌اش را به مدل می‌فرستد و راهنمایی + اکشن برمی‌گرداند.
// اگر OpenRouter (برای مدل Hermes) تنظیم شده باشد مستقیماً از آن استفاده می‌کند؛
// در غیر این صورت از ارائه‌دهنده‌ی فعالِ تنظیمات (مثل DeepSeek) استفاده می‌شود.
func (s Service) CoachAdvise(ctx context.Context, userMessage string, in CoachContextInput) (CoachAdviceResult, error) {
	const op = "aiservice.CoachAdvise"
	useOpenRouter := s.openrouter != nil && s.openrouter.enabled()
	if !useOpenRouter && !s.Enabled() {
		return CoachAdviceResult{}, richerror.New(op).WithMessage("هوش مصنوعی تنظیم نشده است")
	}

	ctxJSON, _ := json.Marshal(in)
	prompt := fmt.Sprintf("وضعیت فعلی کاربر:\n%s\n\nدرخواست کاربر:\n%s", string(ctxJSON), strings.TrimSpace(userMessage))

	var res CoachAdviceResult
	if useOpenRouter {
		var raw string
		err := withLimit(ctx, func() error {
			var err error
			raw, _, err = s.openrouter.completeJSON(ctx, op, coachSystemPrompt, prompt)
			return err
		})
		if err != nil {
			return CoachAdviceResult{}, err
		}
		if err := json.Unmarshal([]byte(raw), &res); err != nil {
			return CoachAdviceResult{}, richerror.New(op).WithErr(err).WithMessage("پاسخ مدل هوش مصنوعی قابل پردازش نبود")
		}
	} else {
		if _, err := s.completeJSON(ctx, op, coachSystemPrompt, prompt, &res); err != nil {
			return CoachAdviceResult{}, err
		}
	}
	res.ReplyFa = strings.TrimSpace(res.ReplyFa)
	if res.ReplyFa == "" {
		return CoachAdviceResult{}, richerror.New(op).WithMessage("پاسخ مربی خالی بود")
	}
	return res, nil
}

