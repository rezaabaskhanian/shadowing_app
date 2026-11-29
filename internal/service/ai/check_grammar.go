package aiservice

import "context"

// GrammarResult - اصلاح گرامری متن آزادانه‌ی کاربر (نه دیالوگ‌های شدوئینگ —
// آن‌ها تکرار یک جمله‌ی مرجع‌اند، جای اصلاح ندارند). اگر خطای گرامریِ
// قابل‌توجهی نباشد، Corrected/Explanation خالی می‌مانند.
type GrammarResult struct {
	Corrected   string `json:"corrected"`
	Explanation string `json:"explanation"`
}

// grammarSystemPrompt هم برای Claude، هم Gemini، هم DeepSeek و هم OpenRouter استفاده می‌شود.
const grammarSystemPrompt = `You review a transcript of a language learner's spoken English (from speech-to-text, may contain minor recognition errors) for grammar mistakes and natural phrasing.

Rules:
- First check for a genuine grammar mistake (verb tense, subject-verb agreement, articles, prepositions, word order). Ignore filler words, minor disfluencies, and recognition artifacts.
- If there is a clear grammar mistake, output the corrected full sentence in "corrected" and ONE short, encouraging, actionable explanation in "explanation" (e.g. "Use past tense because the action happened yesterday.").
- If the grammar is already correct, check if it sounds unnatural, overly literal, or textbook-like. If a native speaker would phrase it noticeably more naturally in everyday conversation, put that natural native phrasing in "corrected" and explain kindly in "explanation" (e.g. "Grammatically correct! A native speaker would naturally say it this way.").
- If the sentence is already both grammatically correct and natural (or too short/unclear to judge), leave both fields as empty strings.
- Never overwhelm the learner with multiple corrections.
- Output ONLY a single valid JSON object. No markdown, no commentary.
{"corrected": string, "explanation": string}`

// CheckGrammar متن آزادانه‌ی کاربر را با ارائه‌دهنده‌ی فعال بررسی می‌کند.
func (s Service) CheckGrammar(ctx context.Context, transcript string) (GrammarResult, error) {
	var result GrammarResult
	err := withLimit(ctx, func() error {
		var err error
		result, err = s.activeProvider().checkGrammar(ctx, transcript)
		return err
	})
	return result, err
}
