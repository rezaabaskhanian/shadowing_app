package speakinglessonservice

import (
	"context"
	"fmt"
	"log/slog"
	"strings"
	"time"

	"shadowing-backend/internal/domain/speakinglesson"
	"shadowing-backend/internal/pkg/richerror"

	"github.com/google/uuid"
)

// GetOrGenerateLesson درس Speak-method صحنه را از کش دیتابیس می‌خواند و در صورت نبودن،
// از روی دیالوگ‌های موجود تولید و همراه با صدای TTS ذخیره می‌کند.
func (s *Service) GetOrGenerateLesson(ctx context.Context, userIDStr, sceneIDStr string) (*LessonWithProgress, error) {
	const op = "speakinglesson.GetOrGenerateLesson"

	userID, err := uuid.Parse(userIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithKind(richerror.KindInvalid).WithMessage("شناسه کاربر نامعتبر است")
	}
	sceneID, err := uuid.Parse(sceneIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithKind(richerror.KindInvalid).WithMessage("شناسه صحنه نامعتبر است")
	}

	lesson, err := s.repo.GetLesson(ctx, sceneID)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	if lesson == nil {
		lesson, err = s.generateAndStoreLesson(ctx, sceneID)
		if err != nil {
			return nil, richerror.New(op).WithErr(err)
		}
	}

	progress, err := s.repo.GetProgress(ctx, userID, sceneID)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	return &LessonWithProgress{Lesson: lesson, Progress: progress}, nil
}

func (s *Service) RegenerateLesson(ctx context.Context, sceneIDStr string) (*speakinglesson.SpeakingLesson, error) {
	const op = "speakinglesson.RegenerateLesson"
	sceneID, err := uuid.Parse(sceneIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithKind(richerror.KindInvalid).WithMessage("شناسه صحنه نامعتبر است")
	}
	return s.generateAndStoreLesson(ctx, sceneID)
}

func (s *Service) generateAndStoreLesson(ctx context.Context, sceneID uuid.UUID) (*speakinglesson.SpeakingLesson, error) {
	const op = "speakinglesson.generateAndStoreLesson"

	sc, err := s.scenes.GetByID(ctx, sceneID.String())
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithKind(richerror.KindNotFound).WithMessage("صحنه پیدا نشد")
	}

	var sb strings.Builder
	for _, hs := range sc.Hotspots {
		for _, d := range hs.Dialogues {
			if strings.TrimSpace(d.OriginalText) == "" {
				continue
			}
			sb.WriteString(fmt.Sprintf("- %s: %s (%s)\n", d.Speaker, d.OriginalText, d.Translation))
		}
	}

	cefr := difficultyToCEFR(sc.Difficulty)
	gen, _, err := s.ai.GenerateSpeakingLesson(ctx, sc.Title, cefr, sb.String())
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}

	for i := range gen.Patterns {
		if gen.Patterns[i].ID == "" {
			gen.Patterns[i].ID = fmt.Sprintf("p%d", i+1)
		}
		if audioURL := s.synthesizeAndSave(ctx, gen.Patterns[i].ExampleEN, "lesson_pattern"); audioURL != "" {
			gen.Patterns[i].AudioURL = audioURL
		}
	}
	for i := range gen.PracticePrompts {
		if gen.PracticePrompts[i].ID == "" {
			gen.PracticePrompts[i].ID = fmt.Sprintf("q%d", i+1)
		}
		if audioURL := s.synthesizeAndSave(ctx, gen.PracticePrompts[i].QuestionEN, "lesson_prompt"); audioURL != "" {
			gen.PracticePrompts[i].AudioURL = audioURL
		}
	}

	lesson := &speakinglesson.SpeakingLesson{
		SceneID:             sceneID,
		CommunicativeGoalFA: gen.CommunicativeGoalFA,
		CommunicativeGoalEN: gen.CommunicativeGoalEN,
		CEFRLevel:           cefr,
		Patterns:            gen.Patterns,
		PracticePrompts:     gen.PracticePrompts,
	}
	if err := s.repo.UpsertLesson(ctx, lesson); err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	return lesson, nil
}

func (s *Service) synthesizeAndSave(ctx context.Context, text, prefix string) string {
	text = strings.TrimSpace(text)
	if text == "" || s.store == nil || s.tts == nil {
		return ""
	}
	cacheKey := normalizeForMatch(text)
	if cacheKey != "" {
		if cached, ok := s.ttsCache.Load(cacheKey); ok {
			if url, ok := cached.(string); ok && url != "" {
				return url
			}
		}
	}

	audio, err := s.tts.GenerateSpeech(ctx, text, "", 1.0)
	if err != nil || len(audio.Data) == 0 {
		if err != nil {
			slog.Warn("speakinglesson: tts failed, falling back to client tts", "err", err)
		}
		return ""
	}
	ext := strings.TrimPrefix(audio.Ext, ".")
	if ext == "" {
		ext = "mp3"
	}
	filename := fmt.Sprintf("%s_%s.%s", prefix, uuid.NewString(), ext)
	url, err := s.store.Save(ctx, filename, audio.Data, audio.ContentType)
	if err != nil {
		slog.Warn("speakinglesson: store audio failed", "err", err)
		return ""
	}
	if cacheKey != "" && url != "" {
		s.ttsCache.Store(cacheKey, url)
	}
	return url
}

// getOrSynthesizeFast فقط در صورت وجود کش آنی برمی‌گرداند و برای پاسخ‌های جدید سقف 1200ms دارد.
func (s *Service) getOrSynthesizeFast(ctx context.Context, text, prefix string) string {
	text = strings.TrimSpace(text)
	if text == "" {
		return ""
	}
	cacheKey := normalizeForMatch(text)
	if cacheKey != "" {
		if cached, ok := s.ttsCache.Load(cacheKey); ok {
			if url, ok := cached.(string); ok && url != "" {
				return url
			}
		}
	}
	if s.store == nil || s.tts == nil {
		return ""
	}
	ttsCtx, cancel := context.WithTimeout(ctx, 1200*time.Millisecond)
	defer cancel()
	return s.synthesizeAndSave(ttsCtx, text, prefix)
}

