package aiservice

import (
	"context"
	"fmt"
	"strings"

	"shadowing-backend/internal/domain/speakinglesson"
	"shadowing-backend/internal/pkg/richerror"
)

type GeneratedSpeakingLesson struct {
	CommunicativeGoalFA string                         `json:"communicative_goal_fa"`
	CommunicativeGoalEN string                         `json:"communicative_goal_en"`
	Patterns            []speakinglesson.LessonPattern `json:"patterns"`
	PracticePrompts     []speakinglesson.PracticePrompt `json:"practice_prompts"`
}

type PracticeEvalInput struct {
	SceneTitle    string
	CEFRLevel     string
	QuestionEN    string
	TargetPattern string
	Acceptable    []string
	UserText      string
	NextQuestion  string
}

type PracticeEvalOutput struct {
	IntentUnderstood  bool   `json:"intent_understood"`
	AnswerAccepted    bool   `json:"answer_accepted"`
	TargetPatternUsed bool   `json:"target_pattern_used"`
	FeedbackType      string `json:"feedback_type"` // "none" | "correction" | "clarification"
	Corrected         string `json:"corrected"`
	NativeUpgrade     string `json:"native_upgrade"`
	ExplanationFA     string `json:"explanation_fa"`
	TutorReplyEN      string `json:"tutor_reply_en"`
	HintFA            string `json:"hint_fa"`
	RetryRecommended  bool   `json:"retry_recommended"`
}

func cefrBand(cefr string) string {
	switch strings.ToUpper(strings.TrimSpace(cefr)) {
	case "B1":
		return "B1"
	case "B2":
		return "B2"
	case "C1", "C2":
		return "C1"
	default:
		return ""
	}
}

// GenerateSpeakingLesson از روی دیالوگ‌های موجود یک صحنه، الگوهای کاربردی (Learn) و
// سوال‌های تعاملی (Practice) متناسب با سطح CEFR می‌سازد.
func (s Service) GenerateSpeakingLesson(ctx context.Context, sceneTitle, cefrLevel, dialoguesText string) (*GeneratedSpeakingLesson, TokenUsage, error) {
	const op = richerror.Op("ai.GenerateSpeakingLesson")

	if strings.TrimSpace(cefrLevel) == "" {
		cefrLevel = "A2"
	}

	systemPrompt := `You are an expert English curriculum designer building a Speak-style interactive speaking lesson for Persian-speaking learners.
Given an existing scene title, CEFR level, and dialogue lines, output ONLY valid JSON matching this schema:
{
  "communicative_goal_fa": "short Persian communicative goal (e.g. سفارش دادن قهوه و پرداخت)",
  "communicative_goal_en": "short English goal",
  "patterns": [
    {
      "id": "p1",
      "pattern_en": "reusable frame with ___ (e.g. I'd like ___, please.)",
      "meaning_fa": "short natural Persian meaning",
      "example_en": "short natural example (4-9 words)",
      "example_fa": "short Persian translation"
    }
  ],
  "practice_prompts": [
    {
      "id": "q1",
      "question_en": "short natural question from the AI tutor",
      "question_fa": "short Persian translation",
      "target_pattern": "I'd like ___, please.",
      "acceptable_examples": ["I'd like a coffee, please.", "Can I get a latte?"],
      "hint_fa": "short Persian hint if learner is stuck"
    }
  ]
}
Rules:
- Generate 2 to 4 reusable patterns derived from the scene dialogues.
- Generate 3 to 4 short interactive practice_prompts in conversational sequence.
- Every practice_prompts[i].question_en MUST be a direct, natural conversational question ending with "?" that puts the learner in a new everyday situation requiring the lesson's target grammar/pattern (never a plain statement or fill-in-the-blank instruction), and question_fa must be its natural Persian question equivalent.
- Keep all English strictly within the target CEFR level.
- Keep all Persian explanations natural, concise, and beginner-friendly.`

	switch cefrBand(cefrLevel) {
	case "B1":
		systemPrompt += `
B1+ Extended Response Rules:
- Each practice_prompts[i].question_en MUST invite a 2-sentence answer with a reason (e.g., asking for a choice or opinion and why).
- Every acceptable_examples entry should be a natural 2-sentence answer (or compound answer using because, so, although, or since).
- Each hint_fa should gently nudge the learner to answer in 2 sentences with a reason.`
	case "B2":
		systemPrompt += `
B2 Contrast & Trade-off Rules:
- Each practice_prompts[i].question_en MUST invite comparing two perspectives or weighing trade-offs (using connectors like on the other hand, even though, as a result, instead of).
- Every acceptable_examples entry should be 2-3 natural B2 sentences expressing nuance or contrast.
- Each hint_fa should nudge the learner to compare sides or add a contrasting reason.`
	case "C1":
		systemPrompt += `
C1 Persuasive & Nuanced Rules:
- Each practice_prompts[i].question_en MUST invite a structured, persuasive, or nuanced opinion with register and implication/example (using connectors like having said that, from my perspective, not only... but also, ultimately).
- Every acceptable_examples entry should be a natural, idiomatic C1 response (2-3 sentences).
- Each hint_fa should nudge the learner toward structured reasoning and precise tone.`
	}

	userText := fmt.Sprintf("Scene Title: %s\nCEFR Level: %s\n\nExisting Dialogues:\n%s", sceneTitle, cefrLevel, dialoguesText)

	var out GeneratedSpeakingLesson
	usage, err := s.completeJSON(ctx, op, systemPrompt, userText, &out)
	if err != nil {
		return nil, usage, err
	}
	return &out, usage, nil
}

// EvaluatePracticeAnswer پاسخ گفتاری کاربر در فاز Practice را معنایی ارزیابی کرده و
// بازخورد کوتاه فارسی + پاسخ بعدی معلم را برمی‌گرداند.
func (s Service) EvaluatePracticeAnswer(ctx context.Context, in PracticeEvalInput) (*PracticeEvalOutput, TokenUsage, error) {
	const op = richerror.Op("ai.EvaluatePracticeAnswer")

	systemPrompt := `You are a supportive English speaking tutor for Persian-speaking learners.
Evaluate the learner's spoken response to a practice question and output ONLY valid JSON:
{
  "intent_understood": true,
  "answer_accepted": true,
  "target_pattern_used": true,
  "feedback_type": "none",
  "corrected": "",
  "native_upgrade": "",
  "explanation_fa": "",
  "tutor_reply_en": "Great! ...",
  "hint_fa": "",
  "retry_recommended": false
}
Rules:
1. Accept any grammatically reasonable alternative that answers the question naturally; do NOT force exact word matching.
2. Do NOT correct minor mistakes if meaning is clear and natural enough for the learner's CEFR level.
3. If an important mistake exists (e.g., wrong phrasing for the lesson goal), set feedback_type="correction", provide ONE short corrected sentence in "corrected", and a 1-sentence Persian explanation in "explanation_fa". Set retry_recommended=true only when retrying genuinely helps.
4. If the learner answer is unclear or off-topic, set intent_understood=false, answer_accepted=false, feedback_type="clarification", and give a gentle Persian hint in "hint_fa" with retry_recommended=true.
5. Encourage the learner warmly in "tutor_reply_en" (1 short sentence).`

	switch cefrBand(in.CEFRLevel) {
	case "B1":
		systemPrompt += `
B1 Evaluation Rules:
- Expect 2 connected sentences OR a reasoned answer using because, so, although, since, however, actually, or for example.
- If the learner gives only a very short single sentence without a reason, set intent_understood=false, answer_accepted=false, feedback_type="clarification", retry_recommended=true, give a natural 2-sentence model in "corrected", and a warm concise Persian nudge in "explanation_fa" and "hint_fa". Leave "native_upgrade" empty.`
	case "B2", "C1":
		band := cefrBand(in.CEFRLevel)
		systemPrompt += fmt.Sprintf(`
%s Advanced Evaluation & Native Upgrade Rules:
- Expect 2+ connected sentences showing nuance, contrast, trade-offs, or structured reasoning.
- If the learner gives only a brief or simplistic single sentence, set intent_understood=false, answer_accepted=false, feedback_type="clarification", retry_recommended=true, give a natural 2-sentence %s model in "corrected", and a warm concise Persian nudge in "explanation_fa" and "hint_fa" asking them to expand with contrast or reasoning.
- Whenever answer_accepted=true, ALWAYS populate "native_upgrade" with ONE crisp, idiomatic, more natural %s paraphrase of the learner's own idea (1-2 sentences preserving their meaning, never identical to their transcript).`, band, band, band)
	}

	userText := fmt.Sprintf(
		"Scene: %s\nCEFR Level: %s\nTutor Question: %s\nTarget Pattern: %s\nAcceptable Examples: %s\nLearner Said: %s\nNext Question Context: %s",
		in.SceneTitle,
		in.CEFRLevel,
		in.QuestionEN,
		in.TargetPattern,
		strings.Join(in.Acceptable, " | "),
		in.UserText,
		in.NextQuestion,
	)

	var out PracticeEvalOutput
	usage, err := s.completeJSON(ctx, op, systemPrompt, userText, &out)
	if err != nil {
		return nil, usage, err
	}
	return &out, usage, nil
}

