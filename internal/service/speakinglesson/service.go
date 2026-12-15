package speakinglessonservice

import (
	"context"
	"fmt"
	"log/slog"
	"os"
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

// normalizeForMatch متن را برای تطبیق دقیقِ Fast Path تمیز می‌کند:
// حروف کوچک، حذف علائم نگارشی و یکی کردن فاصله‌های اضافه.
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
		} else if unicode.IsSpace(r) {
			if !lastSpace {
				b.WriteByte(' ')
				lastSpace = true
			}
		}
		// علائم نگارشی (مثل . , ! ? ' ") حذف می‌شوند تا "I'd" و "Id" یا "coffee." و "coffee" یکسان مقایسه شوند.
	}
	return strings.TrimSpace(b.String())
}

// matchesAcceptableExample بررسی می‌کند آیا پاسخ کاربر دقیقاً با یکی از پاسخ‌های معتبر از پیش تعیین‌شده برابر است.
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

// matchesTargetPattern به‌صورت مستقل بررسی می‌کند که آیا کاربر ساختار الگوی هدف (پیشوند/بخش ثابت الگو) را به کار برده یا نه.
func matchesTargetPattern(transcript, targetPattern string) bool {
	normUser := normalizeForMatch(transcript)
	if normUser == "" || strings.TrimSpace(targetPattern) == "" {
		return false
	}
	// بخش‌های ثابت الگو را از اطراف ___ جدا می‌کنیم و بررسی می‌کنیم همه بخش‌های کلیدی در جمله باشند.
	parts := strings.Split(targetPattern, "___")
	matchedAny := false
	for _, part := range parts {
		normPart := normalizeForMatch(part)
		if len(normPart) < 2 {
			continue
		}
		// کلمات کوتاه انتهایی مثل please را الزامی نمی‌کنیم اگر پیشوند اصلی آمده باشد،
		// اما برای سادگی هر تکه‌ی اصلیِ الگو (به‌جز please تک‌کلمه‌ای) را چک می‌کنیم.
		if normPart == "please" {
			continue
		}
		if !strings.Contains(normUser, normPart) {
			return false
		}
		matchedAny = true
	}
	return matchedAny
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

// getOrSynthesizeFast فقط در صورت وجود کش آنی برمی‌گرداند؛ برای پاسخ‌های غیرکش‌شده‌ی AI
// سقف زمانی کوتاه (1200ms) می‌گذارد تا تاخیر غیرضروری به کاربر تحمیل نشود.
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

	// 1. Transcription (STT)
	transcript := strings.TrimSpace(textInput)
	confidence := 1.0
	var transcribeDurMS int64
	if localAudioPath != "" {
		sttStart := time.Now()
		tr, terr := s.transcriber.TranscribeOnly(ctx, localAudioPath)
		transcribeDurMS = time.Since(sttStart).Milliseconds()
		if terr != nil || strings.TrimSpace(tr) == "" {
			hint := "صدایت واضح شنیده نشد؛ لطفاً کمی واضح‌تر دوباره بگو."
			ttsStart := time.Now()
			replyAudio := s.getOrSynthesizeFast(ctx, "Try again.", "lesson_reply")
			ttsDurMS := time.Since(ttsStart).Milliseconds()
			totalMS := time.Since(totalStart).Milliseconds()
			metrics := &speakinglesson.PracticeTurnMetrics{
				TranscriptionDurationMS: transcribeDurMS,
				EvaluationDurationMS:    0,
				TTSDurationMS:           ttsDurMS,
				TotalDurationMS:         totalMS,
				FastPathUsed:            false,
				ProviderUsed:            "stt_clarification",
			}
			slog.Info("speakinglesson.PracticeTurn",
				"scene_id", sceneIDStr,
				"fast_path_used", false,
				"provider_used", metrics.ProviderUsed,
				"transcription_duration_ms", transcribeDurMS,
				"evaluation_duration_ms", 0,
				"tts_duration_ms", ttsDurMS,
				"total_duration_ms", totalMS,
			)
			return &speakinglesson.PracticeTurnResponse{
				Transcript:              "",
				TranscriptionConfidence: 0.0,
				IntentUnderstood:        false,
				CommunicationSuccess:    false,
				AnswerAccepted:          false,
				TargetPatternUsed:       false,
				Feedback: speakinglesson.TutorFeedback{
					Type:          "clarification",
					ExplanationFA: &hint,
				},
				TutorReplyEN:       "Sorry, I didn't quite catch that. Could you say it once more?",
				TutorReplyAudioURL: replyAudio,
				HintFA:             &hint,
				RetryRecommended:   true,
				LessonCompleted:    false,
				PracticeIndex:      promptIndex,
				TotalPrompts:       len(lesson.PracticePrompts),
				Metrics:            metrics,
			}, nil
		}
		transcript = strings.TrimSpace(tr)
		confidence = 0.94
	}

	if transcript == "" {
		return nil, richerror.New(op).WithKind(richerror.KindInvalid).WithMessage("متن یا فایل صوتی لازم است")
	}

	// 2. Evaluation: Fast Path vs LLM
	var (
		intentUnderstood  bool
		commSuccess       bool
		targetPatternUsed bool
		feedbackType      string
		origPtr           *string
		corrPtr           *string
		expPtr            *string
		hintPtr           *string
		tutorReplyEN      string
		retryRecommended  bool
		fastPathUsed      bool
		providerUsed      string
		evalDurMS         int64
	)

	if matchesAcceptableExample(transcript, prompt.AcceptableExamples) {
		fastPathUsed = true
		providerUsed = "fast_path"
		intentUnderstood = true
		commSuccess = true
		targetPatternUsed = matchesTargetPattern(transcript, prompt.TargetPattern)
		feedbackType = "none"
		tutorReplyEN = "Great!"
		if targetPatternUsed {
			tutorReplyEN = "Excellent!"
		}
		retryRecommended = false
	} else {
		cefr := lesson.CEFRLevel
		if s.profiles != nil {
			if prof, perr := s.profiles.GetByUser(ctx, userID); perr == nil && prof != nil && strings.TrimSpace(string(prof.Level)) != "" {
				cefr = string(prof.Level)
			}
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
		evalDurMS = time.Since(evalStart).Milliseconds()
		if err != nil {
			return nil, richerror.New(op).WithErr(err)
		}

		providerUsed = "llm"
		intentUnderstood = evalOut.IntentUnderstood
		commSuccess = evalOut.AnswerAccepted
		targetPatternUsed = evalOut.TargetPatternUsed || matchesTargetPattern(transcript, prompt.TargetPattern)
		feedbackType = evalOut.FeedbackType
		if feedbackType != "none" && feedbackType != "correction" && feedbackType != "clarification" {
			feedbackType = "none"
		}
		tutorReplyEN = strings.TrimSpace(evalOut.TutorReplyEN)
		if tutorReplyEN == "" {
			if commSuccess {
				tutorReplyEN = "Great!"
			} else {
				tutorReplyEN = "Try again."
			}
		}
		retryRecommended = evalOut.RetryRecommended

		if feedbackType == "correction" || feedbackType == "clarification" {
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

		if feedbackType == "correction" && corrPtr != nil {
			progress.Mistakes = append(progress.Mistakes, speakinglesson.MistakeRecord{
				QuestionEN:     prompt.QuestionEN,
				UserTranscript: transcript,
				Corrected:      *corrPtr,
				ExplanationFA:  evalOut.ExplanationFA,
				CreatedAt:      time.Now(),
			})
		}
	}

	// 3. Continuity & Progress Persistence
	nextIndex := promptIndex
	var nextQuestionEN, nextQuestionAudioURL string
	if commSuccess && !retryRecommended {
		if targetPatternUsed && strings.TrimSpace(prompt.TargetPattern) != "" {
			already := false
			for _, cp := range progress.CompletedPatterns {
				if cp == prompt.TargetPattern {
					already = true
					break
				}
			}
			if !already {
				progress.CompletedPatterns = append(progress.CompletedPatterns, prompt.TargetPattern)
			}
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

	// 4. Cached / Fast-timeout TTS
	ttsStart := time.Now()
	replyAudio := s.getOrSynthesizeFast(ctx, tutorReplyEN, "lesson_reply")
	ttsDurMS := time.Since(ttsStart).Milliseconds()
	totalMS := time.Since(totalStart).Milliseconds()

	metrics := &speakinglesson.PracticeTurnMetrics{
		TranscriptionDurationMS: transcribeDurMS,
		EvaluationDurationMS:    evalDurMS,
		TTSDurationMS:           ttsDurMS,
		TotalDurationMS:         totalMS,
		FastPathUsed:            fastPathUsed,
		ProviderUsed:            providerUsed,
	}

	slog.Info("speakinglesson.PracticeTurn",
		"scene_id", sceneIDStr,
		"fast_path_used", fastPathUsed,
		"provider_used", providerUsed,
		"communication_success", commSuccess,
		"target_pattern_used", targetPatternUsed,
		"transcription_duration_ms", transcribeDurMS,
		"evaluation_duration_ms", evalDurMS,
		"tts_duration_ms", ttsDurMS,
		"total_duration_ms", totalMS,
	)

	return &speakinglesson.PracticeTurnResponse{
		Transcript:              transcript,
		TranscriptionConfidence: confidence,
		IntentUnderstood:        intentUnderstood,
		CommunicationSuccess:    commSuccess,
		AnswerAccepted:          commSuccess,
		TargetPatternUsed:       targetPatternUsed,
		Feedback: speakinglesson.TutorFeedback{
			Type:          feedbackType,
			Original:      origPtr,
			Corrected:     corrPtr,
			ExplanationFA: expPtr,
		},
		TutorReplyEN:         tutorReplyEN,
		TutorReplyAudioURL:   replyAudio,
		NextQuestionEN:       nextQuestionEN,
		NextQuestionAudioURL: nextQuestionAudioURL,
		HintFA:               hintPtr,
		RetryRecommended:     retryRecommended,
		LessonCompleted:      false,
		PracticeIndex:        nextIndex,
		TotalPrompts:         len(lesson.PracticePrompts),
		Metrics:              metrics,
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
