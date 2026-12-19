package aiconversationservice

import scene "shadowing-backend/internal/domain/learning/scene"

// buildCombinedChallengeDirective برای چالش ۳ درس آخر، دستورالعمل متناسب با سطح را برمی‌گرداند.
// در B2 و C1 یک missionSeed هم برمی‌گرداند تا در نوبت‌های بعدی گفتگو (send_turn.go) حفظ شود.
func buildCombinedChallengeDirective(d scene.DifficultyLevel) (topicRule string, missionSeed string) {
	switch d {
	case scene.DifficultyAdvanced:
		mission := "[B2 ROLEPLAY MISSION]: Set up a realistic persuasion/trade-off scenario from the 3 lessons. Gently push back once so the learner must compare options, politely disagree, or justify their decision within 4-5 turns."
		rule := "[COMBINED 3-LESSON CHALLENGE — B2 ROLEPLAY]: Run a 2-minute (4-5 turn) goal-driven roleplay mixing grammar and vocabulary from the learner's last 3 completed lessons. Give the learner a clear goal (persuade you, compare two options, or politely disagree). Push back gently once so they must justify their view using natural contrast connectors (on the other hand, even though, as a result)."
		return rule, mission
	case scene.DifficultyProficient:
		mission := "[C1 ROLEPLAY MISSION]: Adopt a sharp professional persona with a realistic objection tied to the 3 lessons. Challenge the learner to negotiate diplomatically using nuanced register and structured reasoning within 4-5 turns."
		rule := "[COMBINED 3-LESSON CHALLENGE — C1 ROLEPLAY]: Run a 2-minute (4-5 turn) high-register negotiation or persuasion roleplay drawing from the learner's last 3 completed lessons. Raise one realistic objection or counter-argument and reward diplomatic tone, nuanced hedging, and structured reasoning (having said that, from my perspective, ultimately)."
		return rule, mission
	default:
		rule := "[COMBINED 3-LESSON CHALLENGE]: This is a short 2-minute (4-5 turn) real-life conversation challenge mixing grammar patterns and vocabulary from the learner's last 3 completed lessons listed above. Naturally invite the learner to use patterns from all 3 lessons in your questions."
		return rule, ""
	}
}

