-- +migrate Up
CREATE TABLE IF NOT EXISTS scene_speaking_lessons (
    scene_id UUID PRIMARY KEY REFERENCES scenes(id) ON DELETE CASCADE,
    communicative_goal_fa TEXT NOT NULL DEFAULT '',
    communicative_goal_en TEXT NOT NULL DEFAULT '',
    cefr_level TEXT NOT NULL DEFAULT 'A2',
    patterns JSONB NOT NULL DEFAULT '[]'::jsonb,
    practice_prompts JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS speaking_lesson_progress (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scene_id UUID NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
    phase TEXT NOT NULL DEFAULT 'learn',
    completed_patterns JSONB NOT NULL DEFAULT '[]'::jsonb,
    practice_index INT NOT NULL DEFAULT 0,
    mistakes JSONB NOT NULL DEFAULT '[]'::jsonb,
    completed_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, scene_id)
);

CREATE INDEX IF NOT EXISTS idx_speaking_lesson_progress_user_updated
    ON speaking_lesson_progress (user_id, updated_at DESC);

-- +migrate Down
DROP INDEX IF EXISTS idx_speaking_lesson_progress_user_updated;
DROP TABLE IF EXISTS speaking_lesson_progress;
DROP TABLE IF EXISTS scene_speaking_lessons;
