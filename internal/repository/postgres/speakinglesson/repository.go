package postgresspeakinglesson

import (
	"context"
	"encoding/json"
	"errors"

	"shadowing-backend/internal/domain/speakinglesson"
	"shadowing-backend/internal/pkg/richerror"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{db: db}
}

func (r *Repository) GetLesson(ctx context.Context, sceneID uuid.UUID) (*speakinglesson.SpeakingLesson, error) {
	const op = "postgresspeakinglesson.GetLesson"
	var l speakinglesson.SpeakingLesson
	var patternsRaw, promptsRaw []byte

	err := r.db.QueryRow(ctx, `
		SELECT scene_id, communicative_goal_fa, communicative_goal_en, cefr_level, patterns, practice_prompts, created_at, updated_at
		FROM scene_speaking_lessons
		WHERE scene_id = $1
	`, sceneID).Scan(
		&l.SceneID, &l.CommunicativeGoalFA, &l.CommunicativeGoalEN, &l.CEFRLevel,
		&patternsRaw, &promptsRaw, &l.CreatedAt, &l.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, richerror.New(op).WithErr(err)
	}

	_ = json.Unmarshal(patternsRaw, &l.Patterns)
	_ = json.Unmarshal(promptsRaw, &l.PracticePrompts)
	return &l, nil
}

func (r *Repository) UpsertLesson(ctx context.Context, l *speakinglesson.SpeakingLesson) error {
	const op = "postgresspeakinglesson.UpsertLesson"
	patternsRaw, err := json.Marshal(l.Patterns)
	if err != nil {
		return richerror.New(op).WithErr(err)
	}
	promptsRaw, err := json.Marshal(l.PracticePrompts)
	if err != nil {
		return richerror.New(op).WithErr(err)
	}

	_, err = r.db.Exec(ctx, `
		INSERT INTO scene_speaking_lessons (
			scene_id, communicative_goal_fa, communicative_goal_en, cefr_level, patterns, practice_prompts, created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
		ON CONFLICT (scene_id) DO UPDATE SET
			communicative_goal_fa = EXCLUDED.communicative_goal_fa,
			communicative_goal_en = EXCLUDED.communicative_goal_en,
			cefr_level = EXCLUDED.cefr_level,
			patterns = EXCLUDED.patterns,
			practice_prompts = EXCLUDED.practice_prompts,
			updated_at = NOW()
	`, l.SceneID, l.CommunicativeGoalFA, l.CommunicativeGoalEN, l.CEFRLevel, patternsRaw, promptsRaw)
	if err != nil {
		return richerror.New(op).WithErr(err)
	}
	return nil
}

func (r *Repository) GetProgress(ctx context.Context, userID, sceneID uuid.UUID) (*speakinglesson.LessonProgress, error) {
	const op = "postgresspeakinglesson.GetProgress"
	var p speakinglesson.LessonProgress
	var phase string
	var patternsRaw, mistakesRaw []byte

	err := r.db.QueryRow(ctx, `
		SELECT user_id, scene_id, phase, completed_patterns, practice_index, mistakes, completed_at, updated_at
		FROM speaking_lesson_progress
		WHERE user_id = $1 AND scene_id = $2
	`, userID, sceneID).Scan(
		&p.UserID, &p.SceneID, &phase, &patternsRaw, &p.PracticeIndex, &mistakesRaw, &p.CompletedAt, &p.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return &speakinglesson.LessonProgress{
				UserID:            userID,
				SceneID:           sceneID,
				Phase:             speakinglesson.PhaseLearn,
				CompletedPatterns: []string{},
				PracticeIndex:     0,
				Mistakes:          []speakinglesson.MistakeRecord{},
			}, nil
		}
		return nil, richerror.New(op).WithErr(err)
	}
	p.Phase = speakinglesson.LessonPhase(phase)
	_ = json.Unmarshal(patternsRaw, &p.CompletedPatterns)
	_ = json.Unmarshal(mistakesRaw, &p.Mistakes)
	if p.CompletedPatterns == nil {
		p.CompletedPatterns = []string{}
	}
	if p.Mistakes == nil {
		p.Mistakes = []speakinglesson.MistakeRecord{}
	}
	return &p, nil
}

func (r *Repository) SaveProgress(ctx context.Context, p *speakinglesson.LessonProgress) error {
	const op = "postgresspeakinglesson.SaveProgress"
	patternsRaw, err := json.Marshal(p.CompletedPatterns)
	if err != nil {
		return richerror.New(op).WithErr(err)
	}
	mistakesRaw, err := json.Marshal(p.Mistakes)
	if err != nil {
		return richerror.New(op).WithErr(err)
	}

	_, err = r.db.Exec(ctx, `
		INSERT INTO speaking_lesson_progress (
			user_id, scene_id, phase, completed_patterns, practice_index, mistakes, completed_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
		ON CONFLICT (user_id, scene_id) DO UPDATE SET
			phase = EXCLUDED.phase,
			completed_patterns = EXCLUDED.completed_patterns,
			practice_index = EXCLUDED.practice_index,
			mistakes = EXCLUDED.mistakes,
			completed_at = COALESCE(EXCLUDED.completed_at, speaking_lesson_progress.completed_at),
			updated_at = NOW()
	`, p.UserID, p.SceneID, string(p.Phase), patternsRaw, p.PracticeIndex, mistakesRaw, p.CompletedAt)
	if err != nil {
		return richerror.New(op).WithErr(err)
	}
	return nil
}

