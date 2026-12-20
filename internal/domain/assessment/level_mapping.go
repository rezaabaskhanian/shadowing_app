package assessment

// ScoreToLevel یک OverallScore میانگین (۰ تا ۱۰۰، خروجی speecheval) را به یک
// سطح شبیه CEFR نگاشت می‌کند. آستانه‌ها عمداً ساده‌اند و placeholder محسوب
// می‌شوند؛ با داده‌ی واقعی کاربران قابل تنظیم‌اند. هیچ‌جای دیگر کد به مقدار
// دقیق این آستانه‌ها وابسته نیست، فقط به لیست مرتب سطوح.
func ScoreToLevel(avgOverallScore float64) Level {
	switch {
	case avgOverallScore >= 90:
		return LevelC1
	case avgOverallScore >= 75:
		return LevelB2
	case avgOverallScore >= 60:
		return LevelB1
	case avgOverallScore >= 40:
		return LevelA2
	default:
		return LevelA1
	}
}

// SceneDifficulty سطح گفتاری کاربر را به مسیر پیشرفت به سطح بعدی نگاشت می‌کند:
// A1=beginner (A1→A2)، A2=intermediate (تا B1)، B1=advanced (تا B2)،
// B2/C1=proficient (تا C1). نبودِ سطح یا سطح ناشناخته مبتدی (beginner) حساب
// می‌شود، مثل پیش‌فرض GetLevel.
func SceneDifficulty(level Level) string {
	switch level {
	case LevelA1:
		return "beginner"
	case LevelA2:
		return "intermediate"
	case LevelB1:
		return "advanced"
	case LevelB2, LevelC1:
		return "proficient"
	default: // نامشخص
		return "beginner"
	}
}
