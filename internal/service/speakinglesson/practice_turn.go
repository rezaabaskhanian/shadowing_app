package speakinglessonservice

import (
	"context"
	"log/slog"
	"os"
	"strings"
	"time"

	"shadowing-backend/internal/domain/speakinglesson"
	"shadowing-backend/internal/pkg/richerror"

	"github.com/google/uuid"
)

// PracticeTurn پاسخ کاربر در فاز Practice را با مسیر سریع (Fast Path) یا ارزیابی معنایی AI
// بررسی کرده و با اندازه‌گیری دقیق زمان‌ها خروجی ساختاریافته برمی‌گرداند.
func (s *Service) PracticeTurn(ctx context.Context, userIDStr, sceneIDStr, localAudioPath, textInput string, promptIndex int) (*speakinglesson.PracticeTurnResponse, error) {
	const op = "speakinglesson.PracticeTurn"
	totalStart := time.Now()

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
	if s.access != nil {
		if err := s.access.CheckAllowed(ctx, op, userIDStr); err != nil {
			return nil, err
		}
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
	var transcribeDurMS int64
	if localAudioPath != "" {
		sttStart := time.Now()
		tr, terr := s.transcriber.TranscribeOnly(ctx, localAudioPath)
		transcribeDurMS = time.Since(sttStart).Milliseconds()
		if terr != nil || strings.TrimSpace(tr) == "" {
			return s.sttClarificationResponse(ctx, sceneIDStr, promptIndex, len(lesson.PracticePrompts), transcribeDurMS, totalStart), nil
		}
		transcript = strings.TrimSpace(tr)
		confidence = 0.94
	}
	if transcript == "" {
		return nil, richerror.New(op).WithKind(richerror.KindInvalid).WithMessage("متن یا فایل صوتی لازم است")
	}

	evalRes, err := s.evalPracticeTranscript(ctx, op, userID, sceneID, lesson, progress, prompt, promptIndex, transcript)
	if err != nil {
		return nil, err
	}

	nextIndex := promptIndex
	var nextQuestionEN, nextQuestionAudioURL string
	if evalRes.commSuccess && !evalRes.retryRecommended {
		if evalRes.targetPatternUsed && strings.TrimSpace(prompt.TargetPattern) != "" {
			markPatternCompleted(progress, prompt.TargetPattern)
		}
		nextIndex = promptIndex + 1
		if nextIndex >= len(lesson.PracticePrompts) {
			progress.Phase = speakinglesson.PhaseApply
		} else {
			progress.Phase = speakinglesson.PhasePractice
			nextQuestionEN = lesson.PracticePrompts[nextIndex].QuestionEN
			nextQuestionAudioURL = lesson.PracticePrompts[nextIndex].AudioURL
		}
		progress.PracticeIndex = nextIndex
	}
	_ = s.repo.SaveProgress(ctx, progress)

	ttsStart := time.Now()
	replyAudio := s.getOrSynthesizeFast(ctx, evalRes.tutorReplyEN, "lesson_reply")
	ttsDurMS := time.Since(ttsStart).Milliseconds()
	totalMS := time.Since(totalStart).Milliseconds()

	metrics := &speakinglesson.PracticeTurnMetrics{
		TranscriptionDurationMS: transcribeDurMS,
		EvaluationDurationMS:    evalRes.evalDurMS,
		TTSDurationMS:           ttsDurMS,
		TotalDurationMS:         totalMS,
		FastPathUsed:            evalRes.fastPathUsed,
		ProviderUsed:            evalRes.providerUsed,
	}
	slog.Info("speakinglesson.PracticeTurn",
		"scene_id", sceneIDStr, "fast_path_used", evalRes.fastPathUsed, "provider_used", evalRes.providerUsed,
		"communication_success", evalRes.commSuccess, "target_pattern_used", evalRes.targetPatternUsed,
		"total_duration_ms", totalMS,
	)

	return &speakinglesson.PracticeTurnResponse{
		Transcript:              transcript,
		TranscriptionConfidence: confidence,
		IntentUnderstood:        evalRes.intentUnderstood,
		CommunicationSuccess:    evalRes.commSuccess,
		AnswerAccepted:          evalRes.commSuccess,
		TargetPatternUsed:       evalRes.targetPatternUsed,
		Feedback: speakinglesson.TutorFeedback{
			Type: evalRes.feedbackType, Original: evalRes.origPtr, Corrected: evalRes.corrPtr, ExplanationFA: evalRes.expPtr,
		},
		TutorReplyEN:         evalRes.tutorReplyEN,
		TutorReplyAudioURL:   replyAudio,
		NativeUpgrade:        evalRes.nativeUpgrade,
		NextQuestionEN:       nextQuestionEN,
		NextQuestionAudioURL: nextQuestionAudioURL,
		HintFA:               evalRes.hintPtr,
		RetryRecommended:     evalRes.retryRecommended,
		LessonCompleted:      false,
		PracticeIndex:        nextIndex,
		TotalPrompts:         len(lesson.PracticePrompts),
		Metrics:              metrics,
	}, nil
}

func (s *Service) sttClarificationResponse(ctx context.Context, sceneIDStr string, promptIndex, totalPrompts int, transcribeDurMS int64, totalStart time.Time) *speakinglesson.PracticeTurnResponse {
	hint := "صدایت واضح شنیده نشد؛ لطفاً کمی واضح‌تر دوباره بگو."
	ttsStart := time.Now()
	replyAudio := s.getOrSynthesizeFast(ctx, "Try again.", "lesson_reply")
	ttsDurMS := time.Since(ttsStart).Milliseconds()
	totalMS := time.Since(totalStart).Milliseconds()
	slog.Info("speakinglesson.PracticeTurn", "scene_id", sceneIDStr, "fast_path_used", false, "provider_used", "stt_clarification", "total_duration_ms", totalMS)
	return &speakinglesson.PracticeTurnResponse{
		Transcript: "", TranscriptionConfidence: 0.0,
		IntentUnderstood: false, CommunicationSuccess: false, AnswerAccepted: false, TargetPatternUsed: false,
		Feedback:           speakinglesson.TutorFeedback{Type: "clarification", ExplanationFA: &hint},
		TutorReplyEN:       "Sorry, I didn't quite catch that. Could you say it once more?",
		TutorReplyAudioURL: replyAudio,
		HintFA:             &hint,
		RetryRecommended:   true,
		LessonCompleted:    false,
		PracticeIndex:      promptIndex,
		TotalPrompts:       totalPrompts,
		Metrics: &speakinglesson.PracticeTurnMetrics{
			TranscriptionDurationMS: transcribeDurMS, TTSDurationMS: ttsDurMS, TotalDurationMS: totalMS, ProviderUsed: "stt_clarification",
		},
	}
}

func markPatternCompleted(progress *speakinglesson.LessonProgress, pattern string) {
	for _, cp := range progress.CompletedPatterns {
		if cp == pattern {
			return
		}
	}
	progress.CompletedPatterns = append(progress.CompletedPatterns, pattern)
}

