-- +migrate Up
ALTER TABLE habit_activities
    ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS video_url TEXT NOT NULL DEFAULT '';

-- +migrate Down
ALTER TABLE habit_activities
    DROP COLUMN IF EXISTS video_url,
    DROP COLUMN IF EXISTS image_url;

