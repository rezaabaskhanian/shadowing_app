-- +migrate Up
ALTER TABLE video_clip_lines
    ADD COLUMN IF NOT EXISTS is_checkpoint BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS target_phrase TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS target_pattern TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS phrase_meaning_fa TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS confidence DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS exercises JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS video_clip_analysis_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clip_id UUID REFERENCES video_clips(id) ON DELETE CASCADE,
    video_url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    progress_pct INT NOT NULL DEFAULT 0,
    stage TEXT NOT NULL DEFAULT '',
    raw_transcript JSONB NOT NULL DEFAULT '[]'::jsonb,
    ai_suggestions JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_video_analysis_jobs_video_url
    ON video_clip_analysis_jobs (video_url, status, created_at DESC);

-- +migrate Down
DROP INDEX IF EXISTS idx_video_analysis_jobs_video_url;
DROP TABLE IF EXISTS video_clip_analysis_jobs;
ALTER TABLE video_clip_lines
    DROP COLUMN IF EXISTS exercises,
    DROP COLUMN IF EXISTS confidence,
    DROP COLUMN IF EXISTS phrase_meaning_fa,
    DROP COLUMN IF EXISTS target_pattern,
    DROP COLUMN IF EXISTS target_phrase,
    DROP COLUMN IF EXISTS is_checkpoint;

