package speakinglesson

import (
	"time"

	"github.com/google/uuid"
)

type LessonPhase string

const (
	PhaseLearn     LessonPhase = "learn"
	PhasePractice  LessonPhase = "practice"
	PhaseApply     LessonPhase = "apply"
	PhaseCompleted LessonPhase = "completed"
)

// LessonPattern یک الگوی کاربردی است که کاربر در فاز Learn یاد می‌گیرد.
type LessonPattern struct {
	ID        string `json:"id"`
	PatternEN string `json:"pattern_en"`
	MeaningFA string `json:"meaning_fa"`
	ExampleEN string `json:"example_en"`
	ExampleFA string `json:"example_fa"`
	AudioURL  string `json:"audio_url,omitempty"`
}

// PracticePrompt یک سوال تعاملی از معلم AI در فاز Practice است.
type PracticePrompt struct {
	ID                 string   `json:"id"`
	QuestionEN         string   `json:"question_en"`
	QuestionFA         string   `json:"question_fa"`
	TargetPattern      string   `json:"target_pattern"`
	AcceptableExamples []string `json:"acceptable_examples"`
	HintFA             string   `json:"hint_fa"`
	AudioURL           string   `json:"audio_url,omitempty"`
}

// SpeakingLesson داده‌ی ساختاریافته‌ی درس Speak-method برای هر صحنه است.
type SpeakingLesson struct {
	SceneID             uuid.UUID        `json:"scene_id"`
	CommunicativeGoalFA string           `json:"communicative_goal_fa"`
	CommunicativeGoalEN string           `json:"communicative_goal_en"`
	CEFRLevel           string           `json:"cefr_level"`
	Patterns            []LessonPattern  `json:"patterns"`
	PracticePrompts     []PracticePrompt `json:"practice_prompts"`
	CreatedAt           time.Time        `json:"created_at"`
	UpdatedAt           time.Time        `json:"updated_at"`
}

// MistakeRecord اصلاح کاربردیِ ذخیره‌شده در طول درس (برای خلاصه پایان درس و مرور بعدی).
type MistakeRecord struct {
	QuestionEN     string    `json:"question_en"`
	UserTranscript string    `json:"user_transcript"`
	Corrected      string    `json:"corrected"`
	ExplanationFA  string    `json:"explanation_fa"`
	CreatedAt      time.Time `json:"created_at"`
}

// LessonProgress وضعیت پیشرفت کاربر در درس فعلی.
type LessonProgress struct {
	UserID            uuid.UUID       `json:"user_id"`
	SceneID           uuid.UUID       `json:"scene_id"`
	Phase             LessonPhase     `json:"phase"`
	CompletedPatterns []string        `json:"completed_patterns"`
	PracticeIndex     int             `json:"practice_index"`
	Mistakes          []MistakeRecord `json:"mistakes"`
	CompletedAt       *time.Time      `json:"completed_at,omitempty"`
	UpdatedAt         time.Time       `json:"updated_at"`
}

// TutorFeedback ساختار بازخورد کوتاه و غیرمزاحمِ معلم AI.
type TutorFeedback struct {
	Type          string  `json:"type"` // "none" | "correction" | "clarification"
	Original      *string `json:"original"`
	Corrected     *string `json:"corrected"`
	ExplanationFA *string `json:"explanation_fa"`
}

// PracticeTurnMetrics زمان‌سنجی دقیق هر بخش برای مانیتورینگ و محاسبه P95.
type PracticeTurnMetrics struct {
	TranscriptionDurationMS int64  `json:"transcription_duration_ms"`
	EvaluationDurationMS    int64  `json:"evaluation_duration_ms"`
	TTSDurationMS           int64  `json:"tts_duration_ms"`
	TotalDurationMS         int64  `json:"total_duration_ms"`
	FastPathUsed            bool   `json:"fast_path_used"`
	ProviderUsed            string `json:"provider_used"`
}

// PracticeTurnResponse خروجی ساختاریافته‌ی بخش ۸ برای پاسخ هر نوبت Practice.
type PracticeTurnResponse struct {
	Transcript              string               `json:"transcript"`
	TranscriptionConfidence float64              `json:"transcription_confidence"`
	IntentUnderstood        bool                 `json:"intent_understood"`
	CommunicationSuccess    bool                 `json:"communication_success"`
	AnswerAccepted          bool                 `json:"answer_accepted"`
	TargetPatternUsed       bool                 `json:"target_pattern_used"`
	Feedback                TutorFeedback        `json:"feedback"`
	TutorReplyEN            string               `json:"tutor_reply_en"`
	TutorReplyAudioURL      string               `json:"tutor_reply_audio_url,omitempty"`
	NativeUpgrade           string               `json:"native_upgrade,omitempty"`
	NextQuestionEN          string               `json:"next_question_en,omitempty"`
	NextQuestionAudioURL    string               `json:"next_question_audio_url,omitempty"`
	HintFA                  *string              `json:"hint_fa"`
	RetryRecommended        bool                 `json:"retry_recommended"`
	LessonCompleted         bool                 `json:"lesson_completed"`
	PracticeIndex           int                  `json:"practice_index"`
	TotalPrompts            int                  `json:"total_prompts"`
	Metrics                 *PracticeTurnMetrics `json:"metrics,omitempty"`
}

