package aiservice

import (
	"context"
	"encoding/json"
	"strings"
)

// ---------- تکمیل کلیپ ویدیویی (پنل ادمین) ----------

type VideoClipLineDraft struct {
	Speaker string `json:"speaker"`
	Text    string `json:"text"`
}

type VideoClipLineCompletion struct {
	Index         int    `json:"index"`
	Speaker       string `json:"speaker"`
	TranslationFa string `json:"translation_fa"`
}

type VideoClipQuestion struct {
	QuestionFa  string   `json:"question_fa"`
	Options     []string `json:"options"`
	AnswerIndex int      `json:"answer_index"`
}

type VideoClipCompletion struct {
	Lines     []VideoClipLineCompletion `json:"lines"`
	Questions []VideoClipQuestion       `json:"questions"`
}

const completeVideoClipPrompt = `You help an admin prepare a short video clip (a scene from a movie, or a short AI-generated scene) for an English speaking app for Persian speakers.
You get the clip title, an optional Persian description, the learner level, and the numbered dialogue lines in order (from speech-to-text; some may already have a speaker name, others have an empty speaker).

Do three things:
1. speaker: for each line keep the given speaker if not empty; otherwise infer who says it. Use real names if the dialogue or title reveals them (e.g. someone is addressed by name), otherwise use consistent short labels like "Man", "Woman", "Waiter", "Customer", "A", "B". The same person must always get exactly the same label. Consecutive lines are usually (not always) different speakers.
2. translation_fa: a natural, short, spoken-style Persian translation of each line (not word-for-word).
3. questions: 3 to 4 multiple-choice comprehension questions IN PERSIAN that check whether the learner understood what happens in the clip (gist and key details, not single-word trivia). Each has exactly 3 Persian options and answer_index (0-based) of the correct one. Vary the position of the correct answer.

Rules:
- Output ONLY a single valid JSON object. No markdown, no code fences.
- Schema:
{"lines": [{"index": number, "speaker": string, "translation_fa": string}], "questions": [{"question_fa": string, "options": [string, string, string], "answer_index": number}]}
- Return exactly one entry in "lines" per input line, using the given index numbers.`

// CompleteVideoClip گوینده‌ی خطوطِ بی‌گوینده، ترجمه‌ی فارسی و سؤال‌های فهم کلیپ را پیشنهاد می‌دهد.
func (s Service) CompleteVideoClip(ctx context.Context, title, descriptionFa, level string, lines []VideoClipLineDraft) (VideoClipCompletion, error) {
	type numbered struct {
		Index   int    `json:"index"`
		Speaker string `json:"speaker"`
		Text    string `json:"text"`
	}
	in := make([]numbered, 0, len(lines))
	for i, l := range lines {
		in = append(in, numbered{Index: i, Speaker: strings.TrimSpace(l.Speaker), Text: strings.TrimSpace(l.Text)})
	}
	input, _ := json.Marshal(map[string]any{
		"title":          title,
		"description_fa": descriptionFa,
		"level":          level,
		"lines":          in,
	})
	var out VideoClipCompletion
	_, err := s.completeJSON(ctx, "aiservice.CompleteVideoClip", completeVideoClipPrompt, string(input), &out)
	return out, err
}

// ---------- تحلیل هوشمند ویدیو و ساخت Checkpointهای ۳ سطحی (Video Lesson Builder) ----------

type VideoSegmentInput struct {
	Index   int    `json:"index"`
	StartMs int    `json:"start_ms"`
	EndMs   int    `json:"end_ms"`
	Text    string `json:"text"`
}

type CheckpointExerciseAI struct {
	Level                int      `json:"level"`
	Type                 string   `json:"type"`
	PromptFA             string   `json:"prompt_fa"`
	PromptEN             string   `json:"prompt_en,omitempty"`
	Options              []string `json:"options,omitempty"`
	AnswerIndex          int      `json:"answer_index,omitempty"`
	BlankSentence        string   `json:"blank_sentence,omitempty"`
	ExpectedAnswer       string   `json:"expected_answer,omitempty"`
	AcceptableVariations []string `json:"acceptable_variations,omitempty"`
}

type VideoAnalyzedLine struct {
	Index           int                    `json:"index"`
	Speaker         string                 `json:"speaker"`
	TranslationFA   string                 `json:"translation_fa"`
	Confidence      float64                `json:"confidence"`
	IsCheckpoint    bool                   `json:"is_checkpoint"`
	TargetPhrase    string                 `json:"target_phrase"`
	TargetPattern   string                 `json:"target_pattern"`
	PhraseMeaningFA string                 `json:"phrase_meaning_fa"`
	Exercises       []CheckpointExerciseAI `json:"exercises"`
}

type VideoLessonAnalysis struct {
	Lines     []VideoAnalyzedLine `json:"lines"`
	Questions []VideoClipQuestion `json:"questions"`
}

const analyzeVideoLessonPrompt = `You are an expert English curriculum designer building an interactive Video Lesson for Persian-speaking learners.
Given the video title, level, and timestamped speech segments, output ONLY valid JSON:
{
  "lines": [
    {
      "index": 0,
      "speaker": "Customer",
      "translation_fa": "natural Persian translation",
      "confidence": 0.92,
      "is_checkpoint": false,
      "target_phrase": "",
      "target_pattern": "",
      "phrase_meaning_fa": "",
      "exercises": []
    }
  ],
  "questions": [
    {"question_fa": "...", "options": ["...", "...", "..."], "answer_index": 0}
  ]
}
Rules:
1. Identify speaker changes consistently (e.g. "Customer", "Barista", "Man", "Woman").
2. Select ONLY 2 to 4 high-value educational lines as "is_checkpoint": true (reusable conversational expressions, NOT every sentence).
3. For every line with "is_checkpoint": true, fill target_phrase, target_pattern (e.g. "Would you like + noun?"), phrase_meaning_fa, and EXACTLY 3 progressive exercises:
   - Level 1 ("type": "meaning_choice"): 3 Persian options testing phrase meaning + answer_index (0..2).
   - Level 2 ("type": "fill_blank"): blank_sentence (with "___"), 3 English word/phrase options + answer_index + expected_answer.
   - Level 3 ("type": "voice_response"): prompt_fa instructing learner to answer/use the phrase aloud, prompt_en (situational cue), expected_answer, and 2-3 acceptable_variations.
4. Also generate 3 Persian comprehension questions in "questions".`

func (s Service) AnalyzeVideoLesson(ctx context.Context, title, descriptionFa, level string, segs []VideoSegmentInput) (VideoLessonAnalysis, error) {
	input, _ := json.Marshal(map[string]any{
		"title":          title,
		"description_fa": descriptionFa,
		"level":          level,
		"segments":       segs,
	})
	var out VideoLessonAnalysis
	_, err := s.completeJSON(ctx, "aiservice.AnalyzeVideoLesson", analyzeVideoLessonPrompt, string(input), &out)
	return out, err
}

type VideoCheckpointVoiceResult struct {
	ContentCorrect   bool   `json:"content_correct"`
	TargetPhraseUsed bool   `json:"target_phrase_used"`
	FeedbackFA       string `json:"feedback_fa"`
}

func (s Service) EvaluateVideoCheckpointVoice(ctx context.Context, targetPhrase, targetPattern string, acceptable []string, userTranscript string) (VideoCheckpointVoiceResult, error) {
	prompt := `You evaluate a Persian learner's spoken response at a video lesson checkpoint.
Output ONLY valid JSON:
{"content_correct": true, "target_phrase_used": true, "feedback_fa": "short encouraging Persian feedback"}
Maintain two separate dimensions:
- content_correct: true if the learner's response makes sense and answers the prompt naturally (even with different valid wording).
- target_phrase_used: true only if the learner actually used the target phrase or pattern.`
	input, _ := json.Marshal(map[string]any{
		"target_phrase":         targetPhrase,
		"target_pattern":        targetPattern,
		"acceptable_variations": acceptable,
		"learner_transcript":    userTranscript,
	})
	var out VideoCheckpointVoiceResult
	_, err := s.completeJSON(ctx, "aiservice.EvaluateVideoCheckpointVoice", prompt, string(input), &out)
	return out, err
}
