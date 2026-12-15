package postgresvideoclip

import (
	"context"
	"encoding/json"
	"errors"

	"shadowing-backend/internal/pkg/richerror"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type DB struct {
	conn *pgxpool.Pool
}

func New(conn *pgxpool.Pool) DB {
	return DB{conn: conn}
}

type Question struct {
	QuestionFa  string   `json:"question_fa"`
	Options     []string `json:"options"`
	AnswerIndex int      `json:"answer_index"`
}

type CheckpointExercise struct {
	Level                int      `json:"level"` // 1 | 2 | 3
	Type                 string   `json:"type"`  // "meaning_choice" | "fill_blank" | "voice_response"
	PromptFA             string   `json:"prompt_fa"`
	PromptEN             string   `json:"prompt_en,omitempty"`
	Options              []string `json:"options,omitempty"`
	AnswerIndex          int      `json:"answer_index,omitempty"`
	BlankSentence        string   `json:"blank_sentence,omitempty"`
	ExpectedAnswer       string   `json:"expected_answer,omitempty"`
	AcceptableVariations []string `json:"acceptable_variations,omitempty"`
}

type Line struct {
	ID              string               `json:"id,omitempty"`
	Position        int                  `json:"position"`
	Speaker         string               `json:"speaker"`
	Text            string               `json:"text"`
	TranslationFa   string               `json:"translation_fa"`
	StartMs         int                  `json:"start_ms"`
	EndMs           int                  `json:"end_ms"`
	IsCheckpoint    bool                 `json:"is_checkpoint"`
	TargetPhrase    string               `json:"target_phrase,omitempty"`
	TargetPattern   string               `json:"target_pattern,omitempty"`
	PhraseMeaningFA string               `json:"phrase_meaning_fa,omitempty"`
	Confidence      float64              `json:"confidence,omitempty"`
	Exercises       []CheckpointExercise `json:"exercises,omitempty"`
}

type RawTranscriptSegment struct {
	StartMs int     `json:"start_ms"`
	EndMs   int     `json:"end_ms"`
	Text    string  `json:"text"`
	Speaker string  `json:"speaker,omitempty"`
	Conf    float64 `json:"confidence,omitempty"`
}

type AISuggestedClipContent struct {
	Lines     []Line     `json:"lines"`
	Questions []Question `json:"questions"`
}

type AnalysisJob struct {
	ID            string                  `json:"id"`
	ClipID        string                  `json:"clip_id,omitempty"`
	VideoURL      string                  `json:"video_url"`
	Status        string                  `json:"status"` // pending | processing | done | failed
	ProgressPct   int                     `json:"progress_pct"`
	Stage         string                  `json:"stage"`
	RawTranscript []RawTranscriptSegment  `json:"raw_transcript"`
	AISuggestions *AISuggestedClipContent `json:"ai_suggestions,omitempty"`
	ErrorMessage  string                  `json:"error_message,omitempty"`
	CreatedAt     string                  `json:"created_at"`
	UpdatedAt     string                  `json:"updated_at"`
}

type Clip struct {
	ID            string `json:"id"`
	Title         string `json:"title"`
	DescriptionFa string `json:"description_fa"`
	Source        string `json:"source"`      // flow | movie
	Category      string `json:"category"`    // همان دسته‌های صحنه (daily, travel, ...)
	MovieTitle    string `json:"movie_title"` // فقط برای source=movie
	SceneID       string `json:"scene_id,omitempty"` // اختیاری: اگر کلیپ درسیِ یکی از صحنه‌ها باشد
	// اطلاعات داخلی منبع (فقط پنل ادمین؛ سرویس برای اپ صفرشان می‌کند).
	MovieYear    int `json:"movie_year,omitempty"`
	MovieStartMs int `json:"movie_start_ms,omitempty"`
	MovieEndMs   int `json:"movie_end_ms,omitempty"`
	// برای سریال‌ها: شماره‌ی فصل و قسمت (۰ = فیلم). اپ هم این‌ها را می‌بیند.
	Season  int `json:"season"`
	Episode int `json:"episode"`
	// حاشیه‌ی قطع صدای ویدیو قبل و بعد از جمله‌ی کاربر (میلی‌ثانیه).
	MutePaddingMs   int        `json:"mute_padding_ms"`
	VideoURL        string     `json:"video_url"`
	PosterURL       string     `json:"poster_url"`
	Level           string     `json:"level"`
	DurationSeconds int        `json:"duration_seconds"`
	Questions       []Question `json:"questions"`
	Position        int        `json:"position"`
	IsActive        bool       `json:"is_active"`
	CreatedAt       string     `json:"created_at"`
	Lines           []Line     `json:"lines"`
}

// UserClip کلیپ در لیست اپ: بدون خطوط، با تعداد شخصیت‌ها و بهترین امتیاز همین کاربر.
type UserClip struct {
	Clip
	SpeakerCount int `json:"speaker_count"`
	Attempts     int `json:"attempts"`
	BestScore    int `json:"best_score"`
}

const clipColumns = `c.id::text, c.title, c.description_fa, c.source, c.video_url, c.poster_url, c.level,
	c.duration_seconds, c.questions, c.position, c.is_active, c.created_at::text, c.category, c.movie_title,
	c.movie_year, c.movie_start_ms, c.movie_end_ms, c.mute_padding_ms, c.season, c.episode, COALESCE(c.scene_id::text, '')`

func scanClip(row pgx.Row, c *Clip, extra ...any) error {
	var questions []byte
	dest := append([]any{&c.ID, &c.Title, &c.DescriptionFa, &c.Source, &c.VideoURL, &c.PosterURL, &c.Level,
		&c.DurationSeconds, &questions, &c.Position, &c.IsActive, &c.CreatedAt, &c.Category, &c.MovieTitle,
		&c.MovieYear, &c.MovieStartMs, &c.MovieEndMs, &c.MutePaddingMs, &c.Season, &c.Episode, &c.SceneID}, extra...)
	if err := row.Scan(dest...); err != nil {
		return err
	}
	c.Questions = []Question{}
	if len(questions) > 0 {
		_ = json.Unmarshal(questions, &c.Questions)
	}
	c.Lines = []Line{}
	return nil
}

// ListAll همه‌ی کلیپ‌ها برای پنل ادمین (بدون خطوط).
func (r DB) ListAll(ctx context.Context) ([]UserClip, error) {
	const op = "postgresvideoclip.ListAll"
	rows, err := r.conn.Query(ctx, `
		SELECT `+clipColumns+`,
			(SELECT COUNT(DISTINCT speaker) FROM video_clip_lines l WHERE l.clip_id = c.id), 0, 0
		FROM video_clips c ORDER BY c.position, c.created_at`)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	defer rows.Close()
	return scanUserClips(op, rows)
}

// ListActiveForUser کلیپ‌های فعال برای اپ با تعداد تلاش و بهترین امتیاز کاربر.
func (r DB) ListActiveForUser(ctx context.Context, userID string) ([]UserClip, error) {
	const op = "postgresvideoclip.ListActiveForUser"
	rows, err := r.conn.Query(ctx, `
		SELECT `+clipColumns+`,
			(SELECT COUNT(DISTINCT speaker) FROM video_clip_lines l WHERE l.clip_id = c.id),
			COALESCE(a.attempts, 0), COALESCE(a.best_score, 0)
		FROM video_clips c
		LEFT JOIN (
			SELECT clip_id, COUNT(*) AS attempts, MAX(score) AS best_score
			FROM video_clip_attempts WHERE user_id = $1::uuid GROUP BY clip_id
		) a ON a.clip_id = c.id
		WHERE c.is_active AND c.video_url <> ''
		ORDER BY c.position, c.created_at`, userID)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	defer rows.Close()
	return scanUserClips(op, rows)
}

func scanUserClips(op richerror.Op, rows pgx.Rows) ([]UserClip, error) {
	out := make([]UserClip, 0)
	for rows.Next() {
		var c UserClip
		if err := scanClip(rows, &c.Clip, &c.SpeakerCount, &c.Attempts, &c.BestScore); err != nil {
			return nil, richerror.New(op).WithErr(err)
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

// Get یک کلیپ با همه‌ی خطوطش.
func (r DB) Get(ctx context.Context, id string) (Clip, error) {
	const op = "postgresvideoclip.Get"
	var c Clip
	err := scanClip(r.conn.QueryRow(ctx, `SELECT `+clipColumns+` FROM video_clips c WHERE c.id = $1::uuid`, id), &c)
	if errors.Is(err, pgx.ErrNoRows) {
		return Clip{}, richerror.New(op).WithErr(err).WithMessage("کلیپ پیدا نشد").WithKind(richerror.KindNotFound)
	}
	if err != nil {
		return Clip{}, richerror.New(op).WithErr(err)
	}

	rows, err := r.conn.Query(ctx, `
		SELECT id::text, position, speaker, text, translation_fa, start_ms, end_ms,
			is_checkpoint, target_phrase, target_pattern, phrase_meaning_fa, confidence, exercises
		FROM video_clip_lines WHERE clip_id = $1::uuid ORDER BY start_ms, position`, id)
	if err != nil {
		return Clip{}, richerror.New(op).WithErr(err)
	}
	defer rows.Close()
	for rows.Next() {
		var l Line
		var exRaw []byte
		if err := rows.Scan(
			&l.ID, &l.Position, &l.Speaker, &l.Text, &l.TranslationFa, &l.StartMs, &l.EndMs,
			&l.IsCheckpoint, &l.TargetPhrase, &l.TargetPattern, &l.PhraseMeaningFA, &l.Confidence, &exRaw,
		); err != nil {
			return Clip{}, richerror.New(op).WithErr(err)
		}
		if len(exRaw) > 0 {
			_ = json.Unmarshal(exRaw, &l.Exercises)
		}
		c.Lines = append(c.Lines, l)
	}
	return c, rows.Err()
}

// Save کلیپ را می‌سازد (ID خالی) یا به‌روز می‌کند و خطوطش را کامل جایگزین می‌کند،
// همه در یک تراکنش.
func (r DB) Save(ctx context.Context, c Clip) (string, error) {
	const op = "postgresvideoclip.Save"
	questions, err := json.Marshal(c.Questions)
	if err != nil {
		return "", richerror.New(op).WithErr(err)
	}

	tx, err := r.conn.Begin(ctx)
	if err != nil {
		return "", richerror.New(op).WithErr(err)
	}
	defer tx.Rollback(ctx)

	id := c.ID
	if id == "" {
		err = tx.QueryRow(ctx, `
			INSERT INTO video_clips (title, description_fa, source, video_url, poster_url, level, duration_seconds, questions, position, is_active, category, movie_title,
				movie_year, movie_start_ms, movie_end_ms, mute_padding_ms, season, episode, scene_id)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, NULLIF($19, '')::uuid)
			RETURNING id::text`,
			c.Title, c.DescriptionFa, c.Source, c.VideoURL, c.PosterURL, c.Level, c.DurationSeconds, questions, c.Position, c.IsActive,
			c.Category, c.MovieTitle, c.MovieYear, c.MovieStartMs, c.MovieEndMs, c.MutePaddingMs, c.Season, c.Episode, c.SceneID,
		).Scan(&id)
	} else {
		var tag interface{ RowsAffected() int64 }
		tag, err = tx.Exec(ctx, `
			UPDATE video_clips SET title = $2, description_fa = $3, source = $4, video_url = $5, poster_url = $6,
				level = $7, duration_seconds = $8, questions = $9, position = $10, is_active = $11,
				category = $12, movie_title = $13, movie_year = $14, movie_start_ms = $15, movie_end_ms = $16,
				mute_padding_ms = $17, season = $18, episode = $19, scene_id = NULLIF($20, '')::uuid
			WHERE id = $1::uuid`,
			id, c.Title, c.DescriptionFa, c.Source, c.VideoURL, c.PosterURL, c.Level, c.DurationSeconds, questions, c.Position, c.IsActive,
			c.Category, c.MovieTitle, c.MovieYear, c.MovieStartMs, c.MovieEndMs, c.MutePaddingMs, c.Season, c.Episode, c.SceneID)
		if err == nil && tag.RowsAffected() == 0 {
			return "", richerror.New(op).WithMessage("کلیپ پیدا نشد").WithKind(richerror.KindNotFound)
		}
	}
	if err != nil {
		return "", richerror.New(op).WithErr(err).WithMessage("خطا در ذخیره‌ی کلیپ")
	}

	if _, err := tx.Exec(ctx, `DELETE FROM video_clip_lines WHERE clip_id = $1::uuid`, id); err != nil {
		return "", richerror.New(op).WithErr(err)
	}
	for i, l := range c.Lines {
		exRaw, _ := json.Marshal(l.Exercises)
		if len(exRaw) == 0 || string(exRaw) == "null" {
			exRaw = []byte("[]")
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO video_clip_lines (
				clip_id, position, speaker, text, translation_fa, start_ms, end_ms,
				is_checkpoint, target_phrase, target_pattern, phrase_meaning_fa, confidence, exercises
			) VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
			id, i, l.Speaker, l.Text, l.TranslationFa, l.StartMs, l.EndMs,
			l.IsCheckpoint, l.TargetPhrase, l.TargetPattern, l.PhraseMeaningFA, l.Confidence, exRaw); err != nil {
			return "", richerror.New(op).WithErr(err).WithMessage("خطا در ذخیره‌ی دیالوگ‌ها")
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return "", richerror.New(op).WithErr(err)
	}
	return id, nil
}

func (r DB) Delete(ctx context.Context, id string) error {
	const op = "postgresvideoclip.Delete"
	if _, err := r.conn.Exec(ctx, `DELETE FROM video_clips WHERE id = $1::uuid`, id); err != nil {
		return richerror.New(op).WithErr(err).WithMessage("خطا در حذف کلیپ")
	}
	return nil
}

func (r DB) InsertAttempt(ctx context.Context, userID, clipID, speaker string, score int) error {
	const op = "postgresvideoclip.InsertAttempt"
	if _, err := r.conn.Exec(ctx, `
		INSERT INTO video_clip_attempts (user_id, clip_id, speaker, score) VALUES ($1::uuid, $2::uuid, $3, $4)`,
		userID, clipID, speaker, score); err != nil {
		return richerror.New(op).WithErr(err).WithMessage("خطا در ثبت تلاش")
	}
	return nil
}

func (r DB) FindDoneJobByVideoURL(ctx context.Context, videoURL string) (*AnalysisJob, error) {
	const op = "postgresvideoclip.FindDoneJobByVideoURL"
	row := r.conn.QueryRow(ctx, `
		SELECT id::text, COALESCE(clip_id::text, ''), video_url, status, progress_pct, stage,
			raw_transcript, ai_suggestions, error_message, created_at::text, updated_at::text
		FROM video_clip_analysis_jobs
		WHERE video_url = $1 AND status = 'done'
		ORDER BY created_at DESC LIMIT 1`, videoURL)
	job, err := scanAnalysisJob(row)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	return job, nil
}

func (r DB) CreateAnalysisJob(ctx context.Context, clipID, videoURL string) (AnalysisJob, error) {
	const op = "postgresvideoclip.CreateAnalysisJob"
	row := r.conn.QueryRow(ctx, `
		INSERT INTO video_clip_analysis_jobs (clip_id, video_url, status, progress_pct, stage)
		VALUES (NULLIF($1, '')::uuid, $2, 'pending', 5, 'queued')
		RETURNING id::text, COALESCE(clip_id::text, ''), video_url, status, progress_pct, stage,
			raw_transcript, ai_suggestions, error_message, created_at::text, updated_at::text`,
		clipID, videoURL)
	job, err := scanAnalysisJob(row)
	if err != nil {
		return AnalysisJob{}, richerror.New(op).WithErr(err)
	}
	return *job, nil
}

func (r DB) GetAnalysisJob(ctx context.Context, jobID string) (AnalysisJob, error) {
	const op = "postgresvideoclip.GetAnalysisJob"
	row := r.conn.QueryRow(ctx, `
		SELECT id::text, COALESCE(clip_id::text, ''), video_url, status, progress_pct, stage,
			raw_transcript, ai_suggestions, error_message, created_at::text, updated_at::text
		FROM video_clip_analysis_jobs
		WHERE id = $1::uuid`, jobID)
	job, err := scanAnalysisJob(row)
	if errors.Is(err, pgx.ErrNoRows) {
		return AnalysisJob{}, richerror.New(op).WithKind(richerror.KindNotFound).WithMessage("job تحلیل پیدا نشد")
	}
	if err != nil {
		return AnalysisJob{}, richerror.New(op).WithErr(err)
	}
	return *job, nil
}

func (r DB) UpdateAnalysisJob(ctx context.Context, job AnalysisJob) error {
	const op = "postgresvideoclip.UpdateAnalysisJob"
	rawTr, _ := json.Marshal(job.RawTranscript)
	if len(rawTr) == 0 || string(rawTr) == "null" {
		rawTr = []byte("[]")
	}
	aiSug, _ := json.Marshal(job.AISuggestions)
	if len(aiSug) == 0 || string(aiSug) == "null" {
		aiSug = []byte("{}")
	}
	_, err := r.conn.Exec(ctx, `
		UPDATE video_clip_analysis_jobs
		SET status = $2, progress_pct = $3, stage = $4, raw_transcript = $5,
			ai_suggestions = $6, error_message = $7, updated_at = NOW()
		WHERE id = $1::uuid`,
		job.ID, job.Status, job.ProgressPct, job.Stage, rawTr, aiSug, job.ErrorMessage)
	if err != nil {
		return richerror.New(op).WithErr(err)
	}
	return nil
}

func scanAnalysisJob(row pgx.Row) (*AnalysisJob, error) {
	var j AnalysisJob
	var rawTr, aiSug []byte
	if err := row.Scan(
		&j.ID, &j.ClipID, &j.VideoURL, &j.Status, &j.ProgressPct, &j.Stage,
		&rawTr, &aiSug, &j.ErrorMessage, &j.CreatedAt, &j.UpdatedAt,
	); err != nil {
		return nil, err
	}
	j.RawTranscript = []RawTranscriptSegment{}
	if len(rawTr) > 0 {
		_ = json.Unmarshal(rawTr, &j.RawTranscript)
	}
	if len(aiSug) > 2 {
		var sug AISuggestedClipContent
		if err := json.Unmarshal(aiSug, &sug); err == nil && len(sug.Lines) > 0 {
			j.AISuggestions = &sug
		}
	}
	return &j, nil
}
