package speakinglessonservice

import (
	"context"
	"strings"
	"time"

	"shadowing-backend/internal/domain/speakinglesson"
	"shadowing-backend/internal/pkg/richerror"
	aiservice "shadowing-backend/internal/service/ai"

	"github.com/google/uuid"
)

type practiceEvalResult struct {
	intentUnderstood  bool
	commSuccess       bool
	targetPatternUsed bool
	feedbackType      string
	origPtr           *string
	corrPtr           *string
	expPtr            *string
	hintPtr           *string
	tutorReplyEN      string
	nativeUpgrade     string
	retryRecommended  bool
	fastPathUsed      bool
	providerUsed      string
	evalDurMS         int64
}

func (s *Service) evalPracticeTranscript(
	ctx context.Context,
	op richerror.Op,
	userID, sceneID uuid.UUID,
	lesson *speakinglesson.SpeakingLesson,
	progress *speakinglesson.LessonProgress,
	prompt speakinglesson.PracticePrompt,
	promptIndex int,
	transcript string,
) (practiceEvalResult, error) {
	cefr := lesson.CEFRLevel
	if s.profiles != nil {
		if prof, perr := s.profiles.GetByUser(ctx, userID); perr == nil && prof != nil && strings.TrimSpace(string(prof.Level)) != "" {
			cefr = string(prof.Level)
		}
	}

	// برای سطوح پایین‌تر از B2 همچنان Fast Path فعال است؛ در B2/C1 برای تولید native_upgrade همیشه از LLM عبور می‌کنیم.
	if !isB2OrHigher(cefr) && matchesAcceptableExample(transcript, prompt.AcceptableExamples) {
		targetUsed := matchesTargetPattern(transcript, prompt.TargetPattern)
		reply := "Great!"
		if targetUsed {
			reply = "Excellent!"
		}
		return practiceEvalResult{
			intentUnderstood:  true,
			commSuccess:       true,
			targetPatternUsed: targetUsed,
			feedbackType:      "none",
			tutorReplyEN:      reply,
			fastPathUsed:      true,
			providerUsed:      "fast_path",
		}, nil
	}

	sc, _ := s.scenes.GetByID(ctx, sceneID.String())
	nextQ := ""
	if promptIndex+1 < len(lesson.PracticePrompts) {
		nextQ = lesson.PracticePrompts[promptIndex+1].QuestionEN
	}

	evalStart := time.Now()
	evalOut, _, err := s.ai.EvaluatePracticeAnswer(ctx, aiservice.PracticeEvalInput{
		SceneTitle:    sc.Title,
		CEFRLevel:     cefr,
		QuestionEN:    prompt.QuestionEN,
		TargetPattern: prompt.TargetPattern,
		Acceptable:    prompt.AcceptableExamples,
		UserText:      transcript,
		NextQuestion:  nextQ,
	})
	evalDurMS := time.Since(evalStart).Milliseconds()
	if err != nil {
		return practiceEvalResult{}, richerror.New(op).WithErr(err)
	}

	res := practiceEvalResult{
		intentUnderstood:  evalOut.IntentUnderstood,
		commSuccess:       evalOut.AnswerAccepted,
		targetPatternUsed: evalOut.TargetPatternUsed || matchesTargetPattern(transcript, prompt.TargetPattern),
		feedbackType:      evalOut.FeedbackType,
		tutorReplyEN:      strings.TrimSpace(evalOut.TutorReplyEN),
		retryRecommended:  evalOut.RetryRecommended,
		providerUsed:      "llm",
		evalDurMS:         evalDurMS,
	}
	if res.feedbackType != "none" && res.feedbackType != "correction" && res.feedbackType != "clarification" {
		res.feedbackType = "none"
	}
	if res.tutorReplyEN == "" {
		if res.commSuccess {
			res.tutorReplyEN = "Great!"
		} else {
			res.tutorReplyEN = "Try again."
		}
	}
	if res.commSuccess && !res.retryRecommended && isB2OrHigher(cefr) {
		upgrade := strings.TrimSpace(evalOut.NativeUpgrade)
		if upgrade != "" && normalizeForMatch(upgrade) != normalizeForMatch(transcript) {
			res.nativeUpgrade = upgrade
		}
	}
	if res.feedbackType == "correction" || res.feedbackType == "clarification" {
		res.origPtr = &transcript
		if c := strings.TrimSpace(evalOut.Corrected); c != "" {
			res.corrPtr = &c
		}
		if e := strings.TrimSpace(evalOut.ExplanationFA); e != "" {
			res.expPtr = &e
		}
	}
	if h := strings.TrimSpace(evalOut.HintFA); h != "" {
		res.hintPtr = &h
	}
	if res.feedbackType == "correction" && res.corrPtr != nil {
		progress.Mistakes = append(progress.Mistakes, speakinglesson.MistakeRecord{
			QuestionEN:     prompt.QuestionEN,
			UserTranscript: transcript,
			Corrected:      *res.corrPtr,
			ExplanationFA:  evalOut.ExplanationFA,
			CreatedAt:      time.Now(),
		})
	}
	return res, nil
}

