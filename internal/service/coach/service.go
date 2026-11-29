package coachservice

import (
	"context"
	"fmt"
	"math"
	"strings"

	aiservice "shadowing-backend/internal/service/ai"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Service هارنس مربی هوشمند مسیر: وضعیت زنده کاربر را از دیتابیس می‌خواند،
// پیام و پیشنهاد روزانه می‌سازد و دکمه‌های اقدام مستقیم (Deep Actions) را برمی‌گرداند.
type Service struct {
	db    *pgxpool.Pool
	aiSvc *aiservice.Service
}

func New(db *pgxpool.Pool, aiSvc *aiservice.Service) *Service {
	return &Service{db: db, aiSvc: aiSvc}
}

type UserContext struct {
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

type CoachAdvice struct {
	ReplyFa string                  `json:"reply_fa"`
	Actions []aiservice.CoachAction `json:"actions"`
	Context UserContext             `json:"context"`
	Source  string                  `json:"source"` // "ai" | "smart_rule"
}

// LoadContext خلاصه‌ی زنده وضعیت کاربر را از جداول اصلی می‌خواند (تحمل‌خطا: اگر هر کوئری خالی بود ادامه می‌دهد).
func (s *Service) LoadContext(ctx context.Context, userID string) UserContext {
	out := UserContext{Level: "beginner"}

	if s.db == nil || strings.TrimSpace(userID) == "" {
		return out
	}

	var nick, lvl, goal *string
	_ = s.db.QueryRow(ctx, `
		SELECT COALESCE(nickname, ''), COALESCE(scene_level, 'beginner'), COALESCE(learning_goal, '')
		FROM users
		WHERE id = $1::uuid
	`, userID).Scan(&nick, &lvl, &goal)
	if nick != nil {
		out.Nickname = strings.TrimSpace(*nick)
	}
	if lvl != nil && strings.TrimSpace(*lvl) != "" {
		out.Level = strings.TrimSpace(*lvl)
	}
	if goal != nil {
		out.LearningGoal = strings.TrimSpace(*goal)
	}

	_ = s.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM leitner_words
		WHERE user_id = $1::uuid AND next_review <= NOW()
	`, userID).Scan(&out.DueLeitnerCount)

	var avg float64
	_ = s.db.QueryRow(ctx, `
		SELECT COUNT(*), COALESCE(AVG(score), 0)
		FROM scene_dialogue_progress
		WHERE user_id = $1::uuid
	`, userID).Scan(&out.CompletedDialogues, &avg)
	out.AvgScore = math.Round(avg*10) / 10

	// ضعیف‌ترین جمله‌ای که اخیراً تمرین کرده
	_ = s.db.QueryRow(ctx, `
		SELECT d.original_text
		FROM scene_dialogue_progress p
		JOIN dialogues d ON d.id = p.dialogue_id
		WHERE p.user_id = $1::uuid AND p.score > 0 AND p.score < 80
		ORDER BY p.score ASC, p.completed_at DESC
		LIMIT 1
	`, userID).Scan(&out.WeakSentence)

	// اولین سناریوی منتشرشده و باز (بدون ۴۰۰۰ کلمه) متناسب با سطح کاربر
	_ = s.db.QueryRow(ctx, `
		SELECT sc.id::text, sc.title
		FROM scenes sc
		WHERE sc.status = 'published'
		  AND sc.is_locked = FALSE
		  AND sc.title NOT ILIKE '%(Book %'
		  AND sc.title NOT ILIKE '4000%'
		ORDER BY
		  CASE WHEN sc.difficulty = $1 THEN 0 ELSE 1 END,
		  sc."order" ASC
		LIMIT 1
	`, out.Level).Scan(&out.NextSceneID, &out.NextSceneTitle)

	return out
}

// GetDailyBrief پیشنهاد هوشمند فوری برای کارت بالای خانه (بدون تأخیر شبکه LLM).
func (s *Service) GetDailyBrief(ctx context.Context, userID string) CoachAdvice {
	u := s.LoadContext(ctx, userID)
	return buildRuleAdvice(u, "")
}

// AskCoach به سوال یا نیاز کاربر با تکیه بر وضعیت زنده‌اش پاسخ می‌دهد (AI + fallback هوشمند).
func (s *Service) AskCoach(ctx context.Context, userID, message string) CoachAdvice {
	u := s.LoadContext(ctx, userID)
	msg := strings.TrimSpace(message)
	if msg == "" {
		return buildRuleAdvice(u, "")
	}

	if s.aiSvc != nil && s.aiSvc.CoachEnabled() {
		res, err := s.aiSvc.CoachAdvise(ctx, msg, aiservice.CoachContextInput{
			Nickname:           u.Nickname,
			Level:              u.Level,
			LearningGoal:       u.LearningGoal,
			DueLeitnerCount:    u.DueLeitnerCount,
			CompletedDialogues: u.CompletedDialogues,
			AvgScore:           u.AvgScore,
			WeakSentence:       u.WeakSentence,
			NextSceneID:        u.NextSceneID,
			NextSceneTitle:     u.NextSceneTitle,
		})
		if err == nil && len(res.Actions) > 0 {
			return CoachAdvice{
				ReplyFa: res.ReplyFa,
				Actions: res.Actions,
				Context: u,
				Source:  "ai",
			}
		}
		if err == nil {
			// اگر مدل اکشن نداد، خودمان اکشن متناسب را اضافه می‌کنیم
			fallback := buildRuleAdvice(u, msg)
			return CoachAdvice{
				ReplyFa: res.ReplyFa,
				Actions: fallback.Actions,
				Context: u,
				Source:  "ai",
			}
		}
	}

	return buildRuleAdvice(u, msg)
}

func buildRuleAdvice(u UserContext, message string) CoachAdvice {
	lower := strings.ToLower(message)
	actions := make([]aiservice.CoachAction, 0, 2)
	var reply string

	switch {
	case strings.Contains(lower, "لغت") || strings.Contains(lower, "کلمه") || strings.Contains(lower, "واژه") || strings.Contains(lower, "لایتنر"):
		if u.DueLeitnerCount > 0 {
			reply = fmt.Sprintf("الان %d واژه سررسید‌شده در جعبه لایتنر داری. مرور ۳ دقیقه‌ای این کلمات و بعد تمرین دوره ۴۰۰۰ واژه بهترین انتخابه.", u.DueLeitnerCount)
		} else {
			reply = "عالیه! برای تقویت دایره لغاتت، می‌تونی از جعبه لایتنر یا درس‌های داستان‌محور ۴۰۰۰ واژه شروع کنی."
		}
		actions = append(actions,
			aiservice.CoachAction{Type: "open_leitner", Label: "مرور جعبه لایتنر"},
			aiservice.CoachAction{Type: "open_4000_words", Label: "دوره ۴۰۰۰ واژه"},
		)

	case strings.Contains(lower, "مصاحبه") || strings.Contains(lower, "سفر") || strings.Contains(lower, "فرودگاه") || strings.Contains(lower, "سناریو") || strings.Contains(lower, "بساز"):
		reply = "بسیار عالی! می‌توانیم دقیقاً برای همین موقعیت یک سناریوی اختصاصی بسازیم یا مستقیم وارد گفتگوی نقش‌آفرینی با هوش مصنوعی بشوی."
		actions = append(actions,
			aiservice.CoachAction{Type: "open_custom_scene", Label: "ساخت سناریوی اختصاصی", Prompt: message},
			aiservice.CoachAction{Type: "open_roleplay", Label: "گفتگوی نقش‌آفرینی AI"},
		)

	case strings.Contains(lower, "پادکست") || strings.Contains(lower, "شنید") || strings.Contains(lower, "گوش"):
		reply = "برای تقویت گوش و درک شنیداری هم‌سطح خودت، پادکست‌های دو مجری بهترین گزینه هستن."
		actions = append(actions, aiservice.CoachAction{Type: "open_podcasts", Label: "ورود به پادکست‌ها"})

	default:
		namePart := ""
		if u.Nickname != "" {
			namePart = u.Nickname + " عزیز، "
		}
		if u.CompletedDialogues == 0 {
			reply = fmt.Sprintf("%sبرای شروع سریع زیر ۱ دقیقه، پیشنهاد می‌کنم اولین مکالمه سطح خودت رو الان باز کنی و فقط ۱ جمله رو تکرار و ضبط کنی.", namePart)
		} else if u.DueLeitnerCount >= 5 {
			reply = fmt.Sprintf("%s%d لغت آماده مرور در لایتنر داری و میانگین نمرت %.0f٪ هست. اول ۲ دقیقه لایتنر رو مرور کن، بعد برو سراغ سناریوی بعدی!", namePart, u.DueLeitnerCount, u.AvgScore)
			actions = append(actions, aiservice.CoachAction{Type: "open_leitner", Label: fmt.Sprintf("مرور %d لغت لایتنر", u.DueLeitnerCount)})
		} else if u.WeakSentence != "" {
			reply = fmt.Sprintf("%sمیانگین نمرت %.0f٪ هست. اخیراً روی جمله «%s» جای کار داشتی؛ بزن بریم با یک تمرین کوتاه مسلطش بشی!", namePart, u.AvgScore, u.WeakSentence)
		} else {
			reply = fmt.Sprintf("%sمسیرت عالی پیش میره (%d جمله تمرین شده). قدم بعدی پیشنهادی من برای امروز تمرین مکالمه‌ی زیر است:", namePart, u.CompletedDialogues)
		}

		if u.NextSceneID != "" {
			label := "شروع تمرین مکالمه"
			if u.NextSceneTitle != "" {
				label = "تمرین: " + u.NextSceneTitle
			}
			actions = append(actions, aiservice.CoachAction{
				Type:     "open_scene",
				Label:    label,
				TargetID: u.NextSceneID,
			})
		} else {
			actions = append(actions, aiservice.CoachAction{Type: "open_curriculum", Label: "مشاهده نقشه مکالمات"})
		}
	}

	return CoachAdvice{
		ReplyFa: reply,
		Actions: actions,
		Context: u,
		Source:  "smart_rule",
	}
}

