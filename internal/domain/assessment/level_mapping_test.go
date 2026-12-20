package assessment

import "testing"

func TestSceneDifficulty(t *testing.T) {
	cases := []struct {
		level Level
		want  string
	}{
		{LevelA1, "beginner"},
		{LevelA2, "intermediate"},
		{LevelB1, "advanced"},
		{LevelB2, "proficient"},
		{LevelC1, "proficient"},
		{"", "beginner"},
	}

	for _, tc := range cases {
		if got := SceneDifficulty(tc.level); got != tc.want {
			t.Errorf("SceneDifficulty(%q) = %q, want %q", tc.level, got, tc.want)
		}
	}
}

