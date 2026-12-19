package aiconversation

// Status - وضعیت یک گفتگوی آزاد با AI
type Status string

const (
	StatusActive    Status = "active"
	StatusCompleted Status = "completed"
)

// Role - گوینده‌ی یک نوبت گفتگو
type Role string

const (
	RoleUser      Role = "user"
	RoleAssistant Role = "assistant"
)

// MaxUserTurns - سقف سختِ نوبت‌های کاربر؛ صرف‌نظر از تصمیمِ مدل، سرور بعد از
// این نوبت گفتگو را می‌بندد تا هزینه و زمان مکالمه کنترل‌شده بماند.
const MaxUserTurns = 5

// WrapUpFromTurn - از این نوبت به بعد، به مدل گفته می‌شود شروع به جمع‌کردنِ
// گفتگو کند (سیگنال نرم، نه سقفِ اجباری).
const WrapUpFromTurn = 4

// MaxHints - سقفِ سختِ پیشنهادِ جواب در هر گفتگو؛ اگر نامحدود بود کاربر هر
// نوبت جوابِ آماده می‌خواند و تمرینِ حرف‌زدن بی‌معنا می‌شد.
const MaxHints = 3
