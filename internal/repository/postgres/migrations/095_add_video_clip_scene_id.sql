-- internal/repository/postgres/migrations/095_add_video_clip_scene_id.sql
-- +migrate Up

ALTER TABLE video_clips
    ADD COLUMN IF NOT EXISTS scene_id UUID REFERENCES scenes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_video_clips_scene_id
    ON video_clips (scene_id) WHERE scene_id IS NOT NULL;

-- +migrate Down

DROP INDEX IF EXISTS idx_video_clips_scene_id;
ALTER TABLE video_clips DROP COLUMN IF EXISTS scene_id;
