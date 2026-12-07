package learningservice

import (
	"context"
	"fmt"
	"math/rand"
	"strings"

	"shadowing-backend/internal/pkg/richerror"
	"shadowing-backend/internal/service/learning/dto"

	"github.com/google/uuid"
)

// حداکثر تعداد سوال هر کوئیز، و تعداد گزینه‌ی هر سوال (۱ گزینه‌ی درست +
// حداکثر ۳ گزینه‌ی غلط). اگر صحنه/دیتابیس محتوای کافی برای این تعداد گزینه
// نداشته باشد، سوال با گزینه‌های کمتر ساخته می‌شود، نه اینکه کلا حذف شود.
const (
	maxQuizOptions = 4
)

// GenerateSceneQuiz چند سوال چهارگزینه‌ی درک شنیداری از روی دیالوگ‌های
// واقعیِ همین صحنه می‌سازد: متن فارسی به‌عنوان سوال، و جمله‌ی انگلیسیِ درست
// در میان چند گزینه‌ی غلط که از دیالوگ‌های صحنه‌های دیگر (هم‌سطح) گرفته
// می‌شوند. محتوای دستیِ جداگانه لازم نیست — با هر صحنه‌ی جدید خودکار کار
// می‌کند.
func (s Service) GenerateSceneQuiz(ctx context.Context, sceneID string) ([]dto.QuizQuestion, error) {
	const op = "learningservice.GenerateSceneQuiz"

	scene, err := s.repo.GetByID(ctx, sceneID)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}

	type candidate struct {
		dialogueID  string
		original    string
		translation string
		prompt      string
	}

	englishMode := isB1OrHigher(string(scene.Difficulty))
	var candidates []candidate
	for _, h := range scene.Hotspots {
		prevOriginal := ""
		for _, d := range h.Dialogues {
			if d.OriginalText == "" || d.Translation == "" {
				continue
			}
			promptText := d.Translation
			if englishMode {
				if prevOriginal != "" {
					promptText = fmt.Sprintf("What is the best reply to:\n\"%s\"", prevOriginal)
				} else {
					promptText = fmt.Sprintf("How would you start this conversation?\nHint: %s", maskSentenceHint(d.OriginalText))
				}
			}
			candidates = append(candidates, candidate{
				dialogueID:  string(d.ID),
				original:    d.OriginalText,
				translation: d.Translation,
				prompt:      promptText,
			})
			prevOriginal = d.OriginalText
		}
	}

	if len(candidates) == 0 {
		return []dto.QuizQuestion{}, nil
	}

	// کل دیالوگ‌های صحنه به ترتیب در سوال و جواب می‌آیند تا کاربر کل مکالمه را مرور کند
	poolLimit := len(candidates)*(maxQuizOptions-1) + 12
	pool, err := s.repo.RandomDialogueTexts(ctx, sceneID, string(scene.Difficulty), poolLimit)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	// اگر هم‌سطح‌ها کم بودند (مثلاً فقط چند صحنه در این سطح هست)، از هر سطحی
	// تکمیل می‌کنیم تا سوال‌ها گزینه‌ی کافی داشته باشند.
	if len(pool) < len(candidates)*(maxQuizOptions-1) {
		more, err := s.repo.RandomDialogueTexts(ctx, sceneID, "", poolLimit)
		if err != nil {
			return nil, richerror.New(op).WithErr(err)
		}
		pool = append(pool, more...)
	}

	questions := make([]dto.QuizQuestion, 0, len(candidates))
	poolCursor := 0
	for _, c := range candidates {
		options := []string{c.original}
		seen := map[string]bool{c.original: true}

		for len(options) < maxQuizOptions && poolCursor < len(pool) {
			text := pool[poolCursor]
			poolCursor++
			if seen[text] {
				continue
			}
			seen[text] = true
			options = append(options, text)
		}

		// سوالی که فقط یک گزینه (خودِ جواب درست) دارد سوال نیست؛ حذف می‌شود.
		if len(options) < 2 {
			continue
		}

		rand.Shuffle(len(options), func(i, j int) { options[i], options[j] = options[j], options[i] })

		questions = append(questions, dto.QuizQuestion{
			DialogueID: c.dialogueID,
			Prompt:     c.prompt,
			Options:    options,
		})
	}

	return questions, nil
}

func isB1OrHigher(diff string) bool {
	switch strings.ToLower(strings.TrimSpace(diff)) {
	case "intermediate", "advanced", "proficient":
		return true
	default:
		return false
	}
}

func maskSentenceHint(text string) string {
	words := strings.Fields(text)
	if len(words) <= 2 {
		return "..."
	}
	return fmt.Sprintf("%s ... %s", words[0], words[len(words)-1])
}

// CheckSceneQuizAnswers پاسخ‌های ارسالی را با متن واقعیِ دیالوگ‌ها مقایسه
// می‌کند — سمت سرور، نه کلاینت، چون گزینه‌ها هر بار تصادفی ساخته می‌شوند و
// اعتماد به نمره‌ی خودِ کلاینت امن نیست. دیالوگِ نامعتبر/حذف‌شده به‌سادگی
// غلط شمرده می‌شود، نه خطای کل درخواست.
func (s Service) CheckSceneQuizAnswers(ctx context.Context, answers []dto.QuizAnswer) (correct, total int) {
	for _, a := range answers {
		total++
		id, err := uuid.Parse(a.DialogueID)
		if err != nil {
			continue
		}
		d, err := s.repo.GetDialogueByID(ctx, id)
		if err != nil {
			continue
		}
		if d.OriginalText == a.SelectedText {
			correct++
		}
	}

	return correct, total
}
