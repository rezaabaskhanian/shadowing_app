package speakinglessonservice

import (
	"context"
	"errors"
	"os"
	"testing"

	"shadowing-backend/internal/domain/assessment"
	scene "shadowing-backend/internal/domain/learning/scene"
	"shadowing-backend/internal/domain/speakinglesson"
	aiservice "shadowing-backend/internal/service/ai"
	ttsservice "shadowing-backend/internal/service/tts"

	"github.com/google/uuid"
)

type mockRepo struct {
	lesson   *speakinglesson.SpeakingLesson
	progress *speakinglesson.LessonProgress
}

func (m *mockRepo) GetLesson(_ context.Context, _ uuid.UUID) (*speakinglesson.SpeakingLesson, error) {
	return m.lesson, nil
}
func (m *mockRepo) UpsertLesson(_ context.Context, l *speakinglesson.SpeakingLesson) error {
	m.lesson = l
	return nil
}
func (m *mockRepo) GetProgress(_ context.Context, userID, sceneID uuid.UUID) (*speakinglesson.LessonProgress, error) {
	if m.progress != nil {
		return m.progress, nil
	}
	return &speakinglesson.LessonProgress{
		UserID:            userID,
		SceneID:           sceneID,
		Phase:             speakinglesson.PhasePractice,
		CompletedPatterns: []string{},
		Mistakes:          []speakinglesson.MistakeRecord{},
	}, nil
}
func (m *mockRepo) SaveProgress(_ context.Context, p *speakinglesson.LessonProgress) error {
	m.progress = p
	return nil
}

type mockScenes struct {
	sc scene.Scene
}

func (m mockScenes) GetByID(_ context.Context, _ string) (scene.Scene, error) {
	return m.sc, nil
}

type mockProfiles struct{}

func (mockProfiles) GetByUser(_ context.Context, _ uuid.UUID) (*assessment.SpeakingProfile, error) {
	return nil, nil
}

type mockAI struct {
	calls int
	fn    func(in aiservice.PracticeEvalInput) (*aiservice.PracticeEvalOutput, error)
}

func (m *mockAI) GenerateSpeakingLesson(_ context.Context, _, _, _ string) (*aiservice.GeneratedSpeakingLesson, aiservice.TokenUsage, error) {
	return nil, aiservice.TokenUsage{}, nil
}

func (m *mockAI) EvaluatePracticeAnswer(_ context.Context, in aiservice.PracticeEvalInput) (*aiservice.PracticeEvalOutput, aiservice.TokenUsage, error) {
	m.calls++
	out, err := m.fn(in)
	return out, aiservice.TokenUsage{}, err
}

type mockTTS struct {
	calls int
}

func (m *mockTTS) GenerateSpeech(_ context.Context, _ string, _ string, _ float64) (ttsservice.Audio, error) {
	m.calls++
	return ttsservice.Audio{Data: []byte("mp3data"), ContentType: "audio/mpeg", Ext: "mp3"}, nil
}

type mockStore struct{}

func (mockStore) Save(_ context.Context, filename string, _ []byte, _ string) (string, error) {
	return "/uploads/" + filename, nil
}
func (mockStore) Open(_ context.Context, filename string) (string, func(), error) {
	return "/tmp/" + filename, func() {}, nil
}

type mockTranscriber struct {
	text string
	err  error
}

func (m mockTranscriber) TranscribeOnly(_ context.Context, _ string) (string, error) {
	return m.text, m.err
}

func newTestCafeLesson(sceneID uuid.UUID) *speakinglesson.SpeakingLesson {
	return &speakinglesson.SpeakingLesson{
		SceneID:   sceneID,
		CEFRLevel: "A1",
		PracticePrompts: []speakinglesson.PracticePrompt{
			{
				ID:                 "q1",
				QuestionEN:         "What would you like to order?",
				QuestionFA:         "چی دوست دارید سفارش بدید؟",
				TargetPattern:      "I'd like ___, please.",
				AcceptableExamples: []string{"I'd like a coffee, please.", "Can I get a coffee?"},
				AudioURL:           "/uploads/q1.mp3",
			},
			{
				ID:                 "q2",
				QuestionEN:         "What size would you like?",
				QuestionFA:         "چه سایزی می‌خواهید؟",
				TargetPattern:      "Medium, please.",
				AcceptableExamples: []string{"Medium, please."},
				AudioURL:           "/uploads/q2.mp3",
			},
		},
	}
}

func TestPracticeTurn_AcceptanceScenarios(t *testing.T) {
	ctx := context.Background()
	userID := uuid.NewString()
	sceneUUID := uuid.New()
	sceneID := sceneUUID.String()

	t.Run("1. Exact target pattern hits Fast Path with target_pattern_used=true and continuity", func(t *testing.T) {
		repo := &mockRepo{lesson: newTestCafeLesson(sceneUUID)}
		ai := &mockAI{}
		tts := &mockTTS{}
		svc := New(repo, mockScenes{sc: scene.Scene{Title: "Can I Have a Coffee?"}}, mockProfiles{}, ai, tts, mockTranscriber{}, mockStore{}, nil)

		res, err := svc.PracticeTurn(ctx, userID, sceneID, "", "  i'd like   a coffee, please!! ", 0)
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if ai.calls != 0 {
			t.Fatalf("expected 0 LLM calls on Fast Path, got %d", ai.calls)
		}
		if !res.Metrics.FastPathUsed || res.Metrics.ProviderUsed != "fast_path" {
			t.Fatalf("expected fast_path_used=true, got %+v", res.Metrics)
		}
		if !res.CommunicationSuccess || !res.TargetPatternUsed {
			t.Fatalf("expected communication_success=true & target_pattern_used=true, got comm=%v pattern=%v", res.CommunicationSuccess, res.TargetPatternUsed)
		}
		if res.PracticeIndex != 1 || res.NextQuestionEN != "What size would you like?" || res.NextQuestionAudioURL != "/uploads/q2.mp3" {
			t.Fatalf("expected continuity to q2, got idx=%d nextQ=%q audio=%q", res.PracticeIndex, res.NextQuestionEN, res.NextQuestionAudioURL)
		}
		if tts.calls != 1 {
			t.Fatalf("expected 1 TTS call to populate cache, got %d", tts.calls)
		}

		// Second hit on same fixed phrase ("Excellent!") must use 0ms TTS cache
		repo.progress.PracticeIndex = 0
		res2, err := svc.PracticeTurn(ctx, userID, sceneID, "", "I'd like a coffee, please.", 0)
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if tts.calls != 1 || res2.TutorReplyAudioURL == "" {
			t.Fatalf("expected cached TTS audio with no extra TTS call, calls=%d url=%q", tts.calls, res2.TutorReplyAudioURL)
		}
	})

	t.Run("2. Natural alternative in acceptable_examples hits Fast Path with target_pattern_used=false", func(t *testing.T) {
		repo := &mockRepo{lesson: newTestCafeLesson(sceneUUID)}
		ai := &mockAI{}
		svc := New(repo, mockScenes{}, mockProfiles{}, ai, &mockTTS{}, mockTranscriber{}, mockStore{}, nil)

		res, err := svc.PracticeTurn(ctx, userID, sceneID, "", "Can I get a coffee?", 0)
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if ai.calls != 0 || !res.Metrics.FastPathUsed {
			t.Fatalf("expected Fast Path without LLM, ai.calls=%d fast=%v", ai.calls, res.Metrics.FastPathUsed)
		}
		if !res.CommunicationSuccess || res.TargetPatternUsed {
			t.Fatalf("expected comm=true & target_pattern_used=false, got comm=%v pattern=%v", res.CommunicationSuccess, res.TargetPatternUsed)
		}
	})

	t.Run("3 & 4. I like coffee / I want a coffee invoke LLM and return correction", func(t *testing.T) {
		for _, phrase := range []string{"I like coffee.", "I want a coffee."} {
			repo := &mockRepo{lesson: newTestCafeLesson(sceneUUID)}
			ai := &mockAI{
				fn: func(_ aiservice.PracticeEvalInput) (*aiservice.PracticeEvalOutput, error) {
					return &aiservice.PracticeEvalOutput{
						IntentUnderstood:  true,
						AnswerAccepted:    false,
						TargetPatternUsed: false,
						FeedbackType:      "correction",
						Corrected:         "I'd like a coffee, please.",
						ExplanationFA:     "برای سفارش مؤدبانه از I'd like استفاده کن.",
						TutorReplyEN:      "Almost! Try saying it politely.",
						RetryRecommended:  true,
					}, nil
				},
			}
			svc := New(repo, mockScenes{}, mockProfiles{}, ai, &mockTTS{}, mockTranscriber{}, mockStore{}, nil)
			res, err := svc.PracticeTurn(ctx, userID, sceneID, "", phrase, 0)
			if err != nil {
				t.Fatalf("unexpected error for %q: %v", phrase, err)
			}
			if ai.calls != 1 || res.Metrics.FastPathUsed {
				t.Fatalf("expected LLM path for %q", phrase)
			}
			if res.Feedback.Type != "correction" || !res.RetryRecommended || len(repo.progress.Mistakes) != 1 {
				t.Fatalf("expected correction + mistake saved, got feedback=%+v mistakes=%d", res.Feedback, len(repo.progress.Mistakes))
			}
		}
	})

	t.Run("5. Unrelated answer goes to LLM and is not accepted", func(t *testing.T) {
		repo := &mockRepo{lesson: newTestCafeLesson(sceneUUID)}
		ai := &mockAI{
			fn: func(_ aiservice.PracticeEvalInput) (*aiservice.PracticeEvalOutput, error) {
				return &aiservice.PracticeEvalOutput{
					IntentUnderstood:  false,
					AnswerAccepted:    false,
					TargetPatternUsed: false,
					FeedbackType:      "clarification",
					ExplanationFA:     "پاسخ شما به سفارش قهوه مربوط نبود.",
					TutorReplyEN:      "Try ordering a drink.",
					RetryRecommended:  true,
				}, nil
			},
		}
		svc := New(repo, mockScenes{}, mockProfiles{}, ai, &mockTTS{}, mockTranscriber{}, mockStore{}, nil)
		res, err := svc.PracticeTurn(ctx, userID, sceneID, "", "What's the weather today?", 0)
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if res.CommunicationSuccess || !res.RetryRecommended || res.Feedback.Type != "clarification" {
			t.Fatalf("expected clarification & retry, got %+v", res)
		}
	})

	t.Run("6. Unclear audio / STT failure never enters Fast Path and asks for clarification", func(t *testing.T) {
		tmp, err := os.CreateTemp("", "stt_test_*.m4a")
		if err != nil {
			t.Fatal(err)
		}
		tmp.Close()

		repo := &mockRepo{lesson: newTestCafeLesson(sceneUUID)}
		ai := &mockAI{}
		svc := New(repo, mockScenes{}, mockProfiles{}, ai, &mockTTS{}, mockTranscriber{text: "", err: errors.New("unclear")}, mockStore{}, nil)

		res, err := svc.PracticeTurn(ctx, userID, sceneID, tmp.Name(), "", 0)
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if ai.calls != 0 || res.Metrics.FastPathUsed || res.CommunicationSuccess || res.Feedback.Type != "clarification" {
			t.Fatalf("expected stt clarification without Fast Path or LLM, got %+v", res)
		}
	})
}
