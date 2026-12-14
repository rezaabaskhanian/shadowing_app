package speakinglessonservice

import (
	"context"
	"fmt"
	"log/slog"
	"os"
	"strings"
	"time"

	"shadowing-backend/internal/domain/assessment"
	scene "shadowing-backend/internal/domain/learning/scene"
	"shadowing-backend/internal/domain/speakinglesson"
	"shadowing-backend/internal/pkg/filestore"
	"shadowing-backend/internal/pkg/richerror"
	aiservice "shadowing-backend/internal/service/ai"
	aiaccessservice "shadowing-backend/internal/service/aiaccess"
	"shadowing-backend/internal/service/speecheval"
	ttsservice "shadowing-backend/internal/service/tts"

	"github.com/google/uuid"
)

type LessonRepository interface {
	GetLesson(ctx context.Context, sceneID uuid.UUID) (*speakinglesson.SpeakingLesson, error)
	UpsertLesson(ctx context.Context, l *speakinglesson.SpeakingLesson) error
	GetProgress(ctx context.Context, userID, sceneID uuid.UUID) (*speakinglesson.LessonProgress, error)
	SaveProgress(ctx context.Context, p *speakinglesson.LessonProgress) error
}

type SceneRepository interface {
	GetByID(ctx context.Context, id string) (scene.Scene, error)
}

type ProfileRepository interface {
	GetByUser(ctx context.Context, userID uuid.UUID) (*assessment.SpeakingProfile, error)
}

type Service struct {
	repo        LessonRepository
	scenes      SceneRepository
	profiles    ProfileRepository
	ai          aiservice.Service
	tts         ttsservice.Service
	transcriber speecheval.Transcriber
	store       filestore.Store
	access      *aiaccessservice.Service
}

func New(
	repo LessonRepository,
	scenes SceneRepository,
	profiles ProfileRepository,
	ai aiservice.Service,
	tts ttsservice.Service,
	transcriber speecheval.Transcriber,
	store filestore.Store,
	access *aiaccessservice.Service,
) *Service {
	return &Service{
		repo:        repo,
		scenes:      scenes,
		profiles:    profiles,
		ai:          ai,
		tts:         tts,
		transcriber: transcriber,
		store:       store,
		access:      access,
	}
}

type LessonWithProgress struct {
	Lesson   *speakinglesson.SpeakingLesson `json:"lesson"`
	Progress *speakinglesson.LessonProgress `json:"progress"`
}

func difficultyToCEFR(d scene.DifficultyLevel) string {
	switch d {
	case scene.DifficultyStarter:
		return "A1"
	case scene.DifficultyBeginner:
		return "A2"
	case scene.DifficultyIntermediate:
		return "B1"
	case scene.DifficultyAdvanced:
		return "B2"
	case scene.DifficultyProficient:
		return "C1"
	default:
		return "A2"
	}
}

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
	if text == "" || s.store == nil {
		return ""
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
	return url
}

// PracticeTurn پاسخ کاربر در فاز Practice را بررسی، نوبت را پیش برده و خروجی ساختاریافته برمی‌گرداند.
func (s *Service) PracticeTurn(ctx context.Context, userIDStr, sceneIDStr, localAudioPath, textInput string, promptIndex int) (*speakinglesson.PracticeTurnResponse, error) {
	const op = "speakinglesson.PracticeTurn"

	if localAudioPath != "" {
		defer func() {
			if err := os.Remove(localAudioPath); err != nil && !os.IsNotExist(err) {
				slog.Warn("speakinglesson: failed to remove temp recording", "err", err)
			}
		}()
	}

	userID, err := uuid.Parse(userIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithKind(richerror.KindInvalid)
	}
	sceneID, err := uuid.Parse(sceneIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithKind(richerror.KindInvalid)
	}

	if err := s.access.CheckAllowed(ctx, op, userIDStr); err != nil {
		return nil, err
	}

	lesson, err := s.repo.GetLesson(ctx, sceneID)
	if err != nil || lesson == nil || len(lesson.PracticePrompts) == 0 {
		return nil, richerror.New(op).WithMessage("درس پیدا نشد").WithKind(richerror.KindNotFound)
	}
	progress, err := s.repo.GetProgress(ctx, userID, sceneID)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}

	if promptIndex < 0 || promptIndex >= len(lesson.PracticePrompts) {
		promptIndex = progress.PracticeIndex
		if promptIndex >= len(lesson.PracticePrompts) {
			promptIndex = len(lesson.PracticePrompts) - 1
		}
	}
	prompt := lesson.PracticePrompts[promptIndex]

	transcript := strings.TrimSpace(textInput)
	confidence := 1.0
	if localAudioPath != "" {
		tr, terr := s.transcriber.TranscribeOnly(ctx, localAudioPath)
		if terr != nil || strings.TrimSpace(tr) == "" {
			hint := "صدایت واضح شنیده نشد؛ لطفاً کمی واضح‌تر دوباره بگو."
			return &speakinglesson.PracticeTurnResponse{
				Transcript:              "",
				TranscriptionConfidence: 0.0,
				IntentUnderstood:        false,
				AnswerAccepted:          false,
				TargetPatternUsed:       false,
				Feedback: speakinglesson.TutorFeedback{
					Type:          "clarification",
					ExplanationFA: &hint,
				},
				TutorReplyEN:     "Sorry, I didn't quite catch that. Could you say it once more?",
				HintFA:           &hint,
				RetryRecommended: true,
				LessonCompleted:  false,
				PracticeIndex:    promptIndex,
				TotalPrompts:     len(lesson.PracticePrompts),
			}, nil
		}
		transcript = strings.TrimSpace(tr)
		confidence = 0.94
	}

	if transcript == "" {
		return nil, richerror.New(op).WithKind(richerror.KindInvalid).WithMessage("متن یا فایل صوتی لازم است")
	}

	cefr := lesson.CEFRLevel
	if prof, perr := s.profiles.GetByUser(ctx, userID); perr == nil && prof != nil && strings.TrimSpace(string(prof.Level)) != "" {
		cefr = string(prof.Level)
	}
	sc, _ := s.scenes.GetByID(ctx, sceneID.String())

	nextQ := ""
	if promptIndex+1 < len(lesson.PracticePrompts) {
		nextQ = lesson.PracticePrompts[promptIndex+1].QuestionEN
	}

	evalOut, _, err := s.ai.EvaluatePracticeAnswer(ctx, aiservice.PracticeEvalInput{
		SceneTitle:    sc.Title,
		CEFRLevel:     cefr,
		QuestionEN:    prompt.QuestionEN,
		TargetPattern: prompt.TargetPattern,
		Acceptable:    prompt.AcceptableExamples,
		UserText:      transcript,
		NextQuestion:  nextQ,
	})
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}

	var origPtr, corrPtr, expPtr, hintPtr *string
	if evalOut.FeedbackType == "correction" || evalOut.FeedbackType == "clarification" {
		origPtr = &transcript
		if strings.TrimSpace(evalOut.Corrected) != "" {
			c := strings.TrimSpace(evalOut.Corrected)
			corrPtr = &c
		}
		if strings.TrimSpace(evalOut.ExplanationFA) != "" {
			e := strings.TrimSpace(evalOut.ExplanationFA)
			expPtr = &e
		}
	}
	if strings.TrimSpace(evalOut.HintFA) != "" {
		h := strings.TrimSpace(evalOut.HintFA)
		hintPtr = &h
	}

	// ثبت اشتباهات مهم برای خلاصه پایان درس و تمرین مرور آینده
	if evalOut.FeedbackType == "correction" && corrPtr != nil {
		progress.Mistakes = append(progress.Mistakes, speakinglesson.MistakeRecord{
			QuestionEN:     prompt.QuestionEN,
			UserTranscript: transcript,
			Corrected:      *corrPtr,
			ExplanationFA:  evalOut.ExplanationFA,
			CreatedAt:      time.Now(),
		})
	}

	nextIndex := promptIndex
	if evalOut.AnswerAccepted && !evalOut.RetryRecommended {
		nextIndex = promptIndex + 1
		if nextIndex >= len(lesson.PracticePrompts) {
			progress.Phase = speakinglesson.PhaseApply
		} else {
			progress.Phase = speakinglesson.PhasePractice
		}
		progress.PracticeIndex = nextIndex
	}
	_ = s.repo.SaveProgress(ctx, progress)

	replyAudio := s.synthesizeAndSave(ctx, evalOut.TutorReplyEN, "lesson_reply")

	return &speakinglesson.PracticeTurnResponse{
		Transcript:              transcript,
		TranscriptionConfidence: confidence,
		IntentUnderstood:        evalOut.IntentUnderstood,
		AnswerAccepted:          evalOut.AnswerAccepted,
		TargetPatternUsed:       evalOut.TargetPatternUsed,
		Feedback: speakinglesson.TutorFeedback{
			Type:          evalOut.FeedbackType,
			Original:      origPtr,
			Corrected:     corrPtr,
			ExplanationFA: expPtr,
		},
		TutorReplyEN:       evalOut.TutorReplyEN,
		TutorReplyAudioURL: replyAudio,
		HintFA:             hintPtr,
		RetryRecommended:   evalOut.RetryRecommended,
		LessonCompleted:    false,
		PracticeIndex:      nextIndex,
		TotalPrompts:       len(lesson.PracticePrompts),
	}, nil
}

func (s *Service) UpdateProgress(ctx context.Context, userIDStr, sceneIDStr string, phase speakinglesson.LessonPhase, completedPatterns []string, practiceIndex *int) (*speakinglesson.LessonProgress, error) {
	const op = "speakinglesson.UpdateProgress"

	userID, err := uuid.Parse(userIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithKind(richerror.KindInvalid)
	}
	sceneID, err := uuid.Parse(sceneIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithKind(richerror.KindInvalid)
	}

	progress, err := s.repo.GetProgress(ctx, userID, sceneID)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	if phase != "" {
		progress.Phase = phase
		if phase == speakinglesson.PhaseCompleted && progress.CompletedAt == nil {
			now := time.Now()
			progress.CompletedAt = &now
		}
	}
	if completedPatterns != nil {
		progress.CompletedPatterns = completedPatterns
	}
	if practiceIndex != nil && *practiceIndex >= 0 {
		progress.PracticeIndex = *practiceIndex
	}

	if err := s.repo.SaveProgress(ctx, progress); err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	return progress, nil
}
