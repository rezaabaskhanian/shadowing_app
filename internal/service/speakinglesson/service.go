package speakinglessonservice

import (
	"context"
	"strings"
	"sync"
	"time"
	"unicode"

	"shadowing-backend/internal/domain/assessment"
	scene "shadowing-backend/internal/domain/learning/scene"
	"shadowing-backend/internal/domain/speakinglesson"
	"shadowing-backend/internal/pkg/filestore"
	"shadowing-backend/internal/pkg/richerror"
	aiservice "shadowing-backend/internal/service/ai"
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

type LessonAI interface {
	GenerateSpeakingLesson(ctx context.Context, sceneTitle, cefrLevel, dialoguesText string) (*aiservice.GeneratedSpeakingLesson, aiservice.TokenUsage, error)
	EvaluatePracticeAnswer(ctx context.Context, in aiservice.PracticeEvalInput) (*aiservice.PracticeEvalOutput, aiservice.TokenUsage, error)
}

type SpeechSynthesizer interface {
	GenerateSpeech(ctx context.Context, text, voiceID string, speed float64) (ttsservice.Audio, error)
}

type AccessChecker interface {
	CheckAllowed(ctx context.Context, op richerror.Op, userID string) error
}

type Service struct {
	repo        LessonRepository
	scenes      SceneRepository
	profiles    ProfileRepository
	ai          LessonAI
	tts         SpeechSynthesizer
	transcriber speecheval.Transcriber
	store       filestore.Store
	access      AccessChecker
	ttsCache    sync.Map // normalized phrase -> cached audio URL
}

func New(
	repo LessonRepository,
	scenes SceneRepository,
	profiles ProfileRepository,
	ai LessonAI,
	tts SpeechSynthesizer,
	transcriber speecheval.Transcriber,
	store filestore.Store,
	access AccessChecker,
) *Service {
	return &Service{
		repo: repo, scenes: scenes, profiles: profiles, ai: ai,
		tts: tts, transcriber: transcriber, store: store, access: access,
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

func isB2OrHigher(cefr string) bool {
	switch strings.ToUpper(strings.TrimSpace(cefr)) {
	case "B2", "C1", "C2":
		return true
	default:
		return false
	}
}

// normalizeForMatch متن را برای تطبیق دقیقِ Fast Path تمیز می‌کند.
func normalizeForMatch(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	if s == "" {
		return ""
	}
	var b strings.Builder
	b.Grow(len(s))
	lastSpace := false
	for _, r := range s {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			b.WriteRune(r)
			lastSpace = false
		} else if unicode.IsSpace(r) && !lastSpace {
			b.WriteByte(' ')
			lastSpace = true
		}
	}
	return strings.TrimSpace(b.String())
}

func matchesAcceptableExample(transcript string, examples []string) bool {
	normUser := normalizeForMatch(transcript)
	if len(normUser) < 2 {
		return false
	}
	for _, ex := range examples {
		if normEx := normalizeForMatch(ex); normEx != "" && normUser == normEx {
			return true
		}
	}
	return false
}

func matchesTargetPattern(transcript, targetPattern string) bool {
	normUser := normalizeForMatch(transcript)
	if normUser == "" || strings.TrimSpace(targetPattern) == "" {
		return false
	}
	parts := strings.Split(targetPattern, "___")
	matchedAny := false
	for _, part := range parts {
		normPart := normalizeForMatch(part)
		if len(normPart) < 2 || normPart == "please" {
			continue
		}
		if !strings.Contains(normUser, normPart) {
			return false
		}
		matchedAny = true
	}
	return matchedAny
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
