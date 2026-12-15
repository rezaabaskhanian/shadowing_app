// Package videoclipservice «تمرین با ویدیو»: کلیپ کوتاه (ساخته‌شده با Google
// Flow یا تکه‌ای از فیلم‌های معروف) با دیالوگ‌های زمان‌بندی‌شده. کاربر کلیپ را
// می‌بیند، به سؤال‌های فهم جواب می‌دهد، یک شخصیت را انتخاب می‌کند و سر نوبت
// آن شخصیت (که صدای ویدیو قطع می‌شود) جای او حرف می‌زند. نمره‌ی تلفظ هر خط
// با همان ارزیاب شدوئینگ (/v1/shadowing/evaluate با target_text) گرفته می‌شود؛
// اینجا فقط کلیپ‌ها، ابزارهای ادمین و ثبت نتیجه است.
package videoclipservice

import (
	"context"
	"fmt"
	"io"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"shadowing-backend/internal/pkg/audio"
	"shadowing-backend/internal/pkg/filestore"
	"shadowing-backend/internal/pkg/richerror"
	postgresvideoclip "shadowing-backend/internal/repository/postgres/videoclip"
	aiservice "shadowing-backend/internal/service/ai"
	"shadowing-backend/internal/service/speecheval"

	"github.com/google/uuid"
)

type repository interface {
	ListAll(ctx context.Context) ([]postgresvideoclip.UserClip, error)
	ListActiveForUser(ctx context.Context, userID string) ([]postgresvideoclip.UserClip, error)
	Get(ctx context.Context, id string) (postgresvideoclip.Clip, error)
	Save(ctx context.Context, c postgresvideoclip.Clip) (string, error)
	Delete(ctx context.Context, id string) error
	InsertAttempt(ctx context.Context, userID, clipID, speaker string, score int) error
	FindDoneJobByVideoURL(ctx context.Context, videoURL string) (*postgresvideoclip.AnalysisJob, error)
	CreateAnalysisJob(ctx context.Context, clipID, videoURL string) (postgresvideoclip.AnalysisJob, error)
	GetAnalysisJob(ctx context.Context, jobID string) (postgresvideoclip.AnalysisJob, error)
	UpdateAnalysisJob(ctx context.Context, job postgresvideoclip.AnalysisJob) error
}

// segmentTranscriber همان GroqClient — رونویسیِ تکه‌تکه با زمان‌بندی.
type segmentTranscriber interface {
	Enabled() bool
	TranscribeSegments(ctx context.Context, audioPath string) ([]speecheval.Segment, error)
}

type Clip = postgresvideoclip.Clip
type UserClip = postgresvideoclip.UserClip
type Line = postgresvideoclip.Line
type Question = postgresvideoclip.Question
type CheckpointExercise = postgresvideoclip.CheckpointExercise
type AnalysisJob = postgresvideoclip.AnalysisJob

// settingsStore همان settingsservice — برای سوئیچِ سراسریِ «پنهان کردن کلیپ‌های فیلم».
type settingsStore interface {
	Get(key string) string
	Set(ctx context.Context, key, value string) error
}

// KeyHideMovieClips اگر "true" باشد همه‌ی کلیپ‌های «تکه‌ای از فیلم» از اپ
// پنهان می‌شوند (کلیپ‌های Google Flow می‌مانند)؛ از پنل، تب «تمرین با ویدیو».
const KeyHideMovieClips = "VIDEO_CLIPS_HIDE_MOVIE"

// DefaultMutePaddingMs حاشیه‌ی پیش‌فرض قطع صدا قبل و بعد از جمله‌ی کاربر.
const DefaultMutePaddingMs = 250

type Service struct {
	repo        repository
	ai          aiservice.Service
	store       filestore.Store
	groq        segmentTranscriber
	settings    settingsStore
	transcriber speecheval.Transcriber
}

func New(repo repository, ai aiservice.Service, store filestore.Store, groq segmentTranscriber, settings settingsStore) *Service {
	return &Service{repo: repo, ai: ai, store: store, groq: groq, settings: settings}
}

func (s *Service) WithTranscriber(t speecheval.Transcriber) *Service {
	s.transcriber = t
	return s
}

func (s *Service) movieClipsHidden() bool {
	return s.settings != nil && s.settings.Get(KeyHideMovieClips) == "true"
}

// forApp اطلاعات داخلی منبع را از کلیپ برمی‌دارد؛ اپ لازمشان ندارد.
func forApp(c *Clip) {
	c.MovieYear, c.MovieStartMs, c.MovieEndMs = 0, 0, 0
}

func parseID(op richerror.Op, id string) error {
	if _, err := uuid.Parse(id); err != nil {
		return richerror.New(op).WithErr(err).WithMessage("شناسه نامعتبر است").WithKind(richerror.KindInvalid)
	}
	return nil
}

// ---------- اپ ----------

func (s *Service) ListClips(ctx context.Context, userID string) ([]UserClip, error) {
	const op = "videoclip.ListClips"
	if err := parseID(op, userID); err != nil {
		return nil, err
	}
	list, err := s.repo.ListActiveForUser(ctx, userID)
	if err != nil {
		return nil, err
	}
	hideMovies := s.movieClipsHidden()
	out := make([]UserClip, 0, len(list))
	for _, c := range list {
		if hideMovies && c.Source == "movie" {
			continue
		}
		forApp(&c.Clip)
		out = append(out, c)
	}
	return out, nil
}

// GetClip کلیپ با خطوطش برای اپ؛ کلیپ غیرفعال برای کاربر پیدا نمی‌شود.
func (s *Service) GetClip(ctx context.Context, id string) (Clip, error) {
	const op = "videoclip.GetClip"
	if err := parseID(op, id); err != nil {
		return Clip{}, err
	}
	c, err := s.repo.Get(ctx, id)
	if err != nil {
		return Clip{}, err
	}
	if !c.IsActive || (c.Source == "movie" && s.movieClipsHidden()) {
		return Clip{}, richerror.New(op).WithMessage("کلیپ پیدا نشد").WithKind(richerror.KindNotFound)
	}
	forApp(&c)
	return c, nil
}

// RecordAttempt نتیجه‌ی یک اجرا (میانگین نمره‌ی تلفظ خطوط شخصیت انتخابی) را ثبت می‌کند.
func (s *Service) RecordAttempt(ctx context.Context, userID, clipID, speaker string, score int) error {
	const op = "videoclip.RecordAttempt"
	if err := parseID(op, userID); err != nil {
		return err
	}
	if err := parseID(op, clipID); err != nil {
		return err
	}
	speaker = strings.TrimSpace(speaker)
	if speaker == "" {
		return richerror.New(op).WithMessage("شخصیت مشخص نیست").WithKind(richerror.KindInvalid)
	}
	if score < 0 {
		score = 0
	}
	if score > 100 {
		score = 100
	}
	return s.repo.InsertAttempt(ctx, userID, clipID, speaker, score)
}

// ---------- ادمین ----------

func (s *Service) AdminList(ctx context.Context) ([]UserClip, error) {
	return s.repo.ListAll(ctx)
}

func (s *Service) AdminGet(ctx context.Context, id string) (Clip, error) {
	const op = "videoclip.AdminGet"
	if err := parseID(op, id); err != nil {
		return Clip{}, err
	}
	return s.repo.Get(ctx, id)
}

var (
	validLevels  = map[string]bool{"beginner": true, "intermediate": true, "advanced": true, "proficient": true}
	validSources = map[string]bool{"flow": true, "movie": true}
	// همان دسته‌های صحنه‌ها (app: SCENE_CATEGORY_LABEL_KEY)؛ خالی = بدون دسته.
	validCategories = map[string]bool{"migration": true, "career": true, "education": true, "daily": true, "travel": true, "social": true}
)

// AdminSave کلیپ و خطوطش را اعتبارسنجی و ذخیره می‌کند؛ کلیپ با خطوطش برمی‌گردد.
func (s *Service) AdminSave(ctx context.Context, id string, c Clip) (Clip, error) {
	const op = "videoclip.AdminSave"
	invalid := func(msg string) (Clip, error) {
		return Clip{}, richerror.New(op).WithMessage(msg).WithKind(richerror.KindInvalid)
	}

	c.Title = strings.TrimSpace(c.Title)
	c.DescriptionFa = strings.TrimSpace(c.DescriptionFa)
	if c.Title == "" {
		return invalid("عنوان کلیپ الزامی است")
	}
	if !validSources[c.Source] {
		c.Source = "flow"
	}
	if !validLevels[c.Level] {
		c.Level = "beginner"
	}
	if !validCategories[c.Category] {
		c.Category = ""
	}
	c.MovieTitle = strings.TrimSpace(c.MovieTitle)
	if c.Source != "movie" {
		c.MovieTitle = ""
		c.MovieYear, c.MovieStartMs, c.MovieEndMs = 0, 0, 0
		c.Season, c.Episode = 0, 0
	}
	if c.Season < 0 || c.Season > 99 || c.Episode < 0 || c.Episode > 999 {
		return invalid("شماره‌ی فصل/قسمت درست نیست")
	}
	if c.Episode > 0 && c.Season == 0 {
		c.Season = 1
	}
	if c.MovieYear != 0 && (c.MovieYear < 1880 || c.MovieYear > 2100) {
		return invalid("سال فیلم درست نیست")
	}
	if c.MovieStartMs < 0 || c.MovieEndMs < 0 || (c.MovieEndMs > 0 && c.MovieEndMs <= c.MovieStartMs) {
		return invalid("زمان شروع/پایان صحنه در فیلم درست نیست")
	}
	if c.MutePaddingMs < 0 || c.MutePaddingMs > 1000 {
		return invalid("حاشیه‌ی قطع صدا باید بین ۰ تا ۱۰۰۰ میلی‌ثانیه باشد")
	}

	lines := make([]Line, 0, len(c.Lines))
	for i, l := range c.Lines {
		l.Speaker = strings.TrimSpace(l.Speaker)
		l.Text = strings.TrimSpace(l.Text)
		l.TranslationFa = strings.TrimSpace(l.TranslationFa)
		if l.Text == "" {
			continue
		}
		if l.Speaker == "" {
			return invalid(fmt.Sprintf("گوینده‌ی دیالوگ %d مشخص نیست", i+1))
		}
		if l.StartMs < 0 || l.EndMs <= l.StartMs {
			return invalid(fmt.Sprintf("زمان شروع/پایان دیالوگ %d درست نیست", i+1))
		}
		lines = append(lines, l)
	}
	sort.SliceStable(lines, func(i, j int) bool { return lines[i].StartMs < lines[j].StartMs })
	c.Lines = lines

	questions := make([]Question, 0, len(c.Questions))
	for i, q := range c.Questions {
		q.QuestionFa = strings.TrimSpace(q.QuestionFa)
		if q.QuestionFa == "" {
			continue
		}
		opts := make([]string, 0, len(q.Options))
		for _, o := range q.Options {
			if o = strings.TrimSpace(o); o != "" {
				opts = append(opts, o)
			}
		}
		if len(opts) < 2 || q.AnswerIndex < 0 || q.AnswerIndex >= len(opts) {
			return invalid(fmt.Sprintf("سؤال %d باید حداقل دو گزینه و یک جواب درست داشته باشد", i+1))
		}
		q.Options = opts
		questions = append(questions, q)
	}
	c.Questions = questions

	if c.IsActive && (c.VideoURL == "" || len(c.Lines) == 0) {
		return invalid("برای فعال کردن کلیپ، ویدیو و حداقل یک دیالوگ لازم است")
	}

	if id != "" {
		if err := parseID(op, id); err != nil {
			return Clip{}, err
		}
	}
	c.ID = id
	savedID, err := s.repo.Save(ctx, c)
	if err != nil {
		return Clip{}, err
	}
	return s.repo.Get(ctx, savedID)
}

// Settings تنظیمات سراسری «تمرین با ویدیو» در پنل ادمین.
type Settings struct {
	HideMovieClips bool `json:"hide_movie_clips"`
}

func (s *Service) AdminGetSettings() Settings {
	return Settings{HideMovieClips: s.movieClipsHidden()}
}

func (s *Service) AdminSaveSettings(ctx context.Context, st Settings) (Settings, error) {
	const op = "videoclip.AdminSaveSettings"
	if s.settings == nil {
		return Settings{}, richerror.New(op).WithMessage("تنظیمات در دسترس نیست")
	}
	value := "false"
	if st.HideMovieClips {
		value = "true"
	}
	if err := s.settings.Set(ctx, KeyHideMovieClips, value); err != nil {
		return Settings{}, richerror.New(op).WithErr(err).WithMessage("خطا در ذخیره‌ی تنظیمات")
	}
	return s.AdminGetSettings(), nil
}

func (s *Service) AdminDelete(ctx context.Context, id string) error {
	const op = "videoclip.AdminDelete"
	if err := parseID(op, id); err != nil {
		return err
	}
	return s.repo.Delete(ctx, id)
}

// maxDetectSeconds بیشتر از این از صدای کلیپ برای تشخیص دیالوگ فرستاده نمی‌شود.
const maxDetectSeconds = 300

// AdminStartAnalyze یک Job پس‌زمینه برای تحلیل کامل ویدیو (Whisper + AI + Checkpointهای ۳ سطحی)
// می‌سازد. اگر همین ویدیو قبلاً با موفقیت تحلیل شده باشد (و force=false)، نتیجه‌ی کش برمی‌گردد.
func (s *Service) AdminStartAnalyze(ctx context.Context, clipID, videoURL, title, descriptionFa, level string, force bool) (AnalysisJob, error) {
	const op = "videoclip.AdminStartAnalyze"
	videoURL = strings.TrimSpace(videoURL)
	if videoURL == "" {
		return AnalysisJob{}, richerror.New(op).WithKind(richerror.KindInvalid).WithMessage("آدرس ویدیو الزامی است")
	}
	if !force {
		if existing, err := s.repo.FindDoneJobByVideoURL(ctx, videoURL); err == nil && existing != nil {
			return *existing, nil
		}
	}
	if s.groq == nil || !s.groq.Enabled() {
		return AnalysisJob{}, richerror.New(op).WithKind(richerror.KindInvalid).WithMessage("کلید Groq (GROQ_API_KEY) برای استخراج زمان‌بندی دیالوگ‌ها تنظیم نشده است")
	}

	job, err := s.repo.CreateAnalysisJob(ctx, clipID, videoURL)
	if err != nil {
		return AnalysisJob{}, err
	}

	go s.runAnalysisJob(job, strings.TrimSpace(title), strings.TrimSpace(descriptionFa), strings.TrimSpace(level))
	return job, nil
}

func (s *Service) AdminGetAnalyzeJob(ctx context.Context, jobID string) (AnalysisJob, error) {
	const op = "videoclip.AdminGetAnalyzeJob"
	if err := parseID(op, jobID); err != nil {
		return AnalysisJob{}, err
	}
	return s.repo.GetAnalysisJob(ctx, jobID)
}

func (s *Service) runAnalysisJob(job AnalysisJob, title, descriptionFa, level string) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
	defer cancel()

	fail := func(msg string) {
		job.Status = "failed"
		job.ErrorMessage = msg
		_ = s.repo.UpdateAnalysisJob(ctx, job)
	}

	job.Status = "processing"
	job.ProgressPct = 20
	job.Stage = "extracting_audio"
	_ = s.repo.UpdateAnalysisJob(ctx, job)

	videoPath, cleanup, err := s.localVideo(ctx, job.VideoURL)
	if err != nil {
		fail("فایل ویدیو در دسترس نیست")
		return
	}
	defer cleanup()

	wavPath, err := audio.ToWAV16kMonoMax(ctx, videoPath, maxDetectSeconds)
	if err != nil {
		fail("جدا کردن صدای ویدیو ناموفق بود")
		return
	}
	defer os.Remove(wavPath)

	job.ProgressPct = 45
	job.Stage = "transcribing"
	_ = s.repo.UpdateAnalysisJob(ctx, job)

	segs, err := s.groq.TranscribeSegments(ctx, wavPath)
	if err != nil || len(segs) == 0 {
		fail("تشخیص گفتار ویدیو با Whisper ناموفق بود")
		return
	}

	rawSegs := make([]postgresvideoclip.RawTranscriptSegment, 0, len(segs))
	aiInputs := make([]aiservice.VideoSegmentInput, 0, len(segs))
	for i, sg := range segs {
		start, end := int(sg.Start*1000), int(sg.End*1000)
		if end <= start {
			end = start + 500
		}
		rawSegs = append(rawSegs, postgresvideoclip.RawTranscriptSegment{
			StartMs: start,
			EndMs:   end,
			Text:    sg.Text,
			Conf:    0.9,
		})
		aiInputs = append(aiInputs, aiservice.VideoSegmentInput{
			Index:   i,
			StartMs: start,
			EndMs:   end,
			Text:    sg.Text,
		})
	}
	job.RawTranscript = rawSegs
	job.ProgressPct = 70
	job.Stage = "analyzing_ai"
	_ = s.repo.UpdateAnalysisJob(ctx, job)

	if level == "" {
		level = "beginner"
	}
	analysis, err := s.ai.AnalyzeVideoLesson(ctx, title, descriptionFa, level, aiInputs)
	if err != nil {
		fail("تحلیل آموزشی و پیشنهاد Checkpoint با AI ناموفق بود: " + err.Error())
		return
	}

	byIdx := make(map[int]aiservice.VideoAnalyzedLine, len(analysis.Lines))
	for _, al := range analysis.Lines {
		byIdx[al.Index] = al
	}

	outLines := make([]Line, 0, len(rawSegs))
	for i, raw := range rawSegs {
		l := Line{
			Position: i,
			Text:     raw.Text,
			StartMs:  raw.StartMs,
			EndMs:    raw.EndMs,
		}
		if al, ok := byIdx[i]; ok {
			l.Speaker = strings.TrimSpace(al.Speaker)
			l.TranslationFa = strings.TrimSpace(al.TranslationFA)
			l.Confidence = al.Confidence
			l.IsCheckpoint = al.IsCheckpoint
			l.TargetPhrase = strings.TrimSpace(al.TargetPhrase)
			l.TargetPattern = strings.TrimSpace(al.TargetPattern)
			l.PhraseMeaningFA = strings.TrimSpace(al.PhraseMeaningFA)
			for _, ex := range al.Exercises {
				l.Exercises = append(l.Exercises, CheckpointExercise{
					Level:                ex.Level,
					Type:                 ex.Type,
					PromptFA:             ex.PromptFA,
					PromptEN:             ex.PromptEN,
					Options:              ex.Options,
					AnswerIndex:          ex.AnswerIndex,
					BlankSentence:        ex.BlankSentence,
					ExpectedAnswer:       ex.ExpectedAnswer,
					AcceptableVariations: ex.AcceptableVariations,
				})
			}
		}
		outLines = append(outLines, l)
	}

	outQs := make([]Question, 0, len(analysis.Questions))
	for _, q := range analysis.Questions {
		outQs = append(outQs, Question{
			QuestionFa:  q.QuestionFa,
			Options:     q.Options,
			AnswerIndex: q.AnswerIndex,
		})
	}

	job.AISuggestions = &postgresvideoclip.AISuggestedClipContent{
		Lines:     outLines,
		Questions: outQs,
	}
	job.Status = "done"
	job.ProgressPct = 100
	job.Stage = "ready"
	_ = s.repo.UpdateAnalysisJob(ctx, job)
}

type CheckpointCheckResult struct {
	Transcript       string `json:"transcript"`
	ContentCorrect   bool   `json:"content_correct"`
	TargetPhraseUsed bool   `json:"target_phrase_used"`
	FeedbackFA       string `json:"feedback_fa"`
}

func (s *Service) CheckCheckpointVoice(ctx context.Context, clipID string, linePosition int, localAudioPath, textInput string) (CheckpointCheckResult, error) {
	const op = "videoclip.CheckCheckpointVoice"
	if localAudioPath != "" {
		defer os.Remove(localAudioPath)
	}
	if err := parseID(op, clipID); err != nil {
		return CheckpointCheckResult{}, err
	}
	clip, err := s.repo.Get(ctx, clipID)
	if err != nil {
		return CheckpointCheckResult{}, err
	}
	var targetLine *Line
	for i := range clip.Lines {
		if clip.Lines[i].Position == linePosition || i == linePosition {
			targetLine = &clip.Lines[i]
			break
		}
	}
	if targetLine == nil {
		return CheckpointCheckResult{}, richerror.New(op).WithKind(richerror.KindNotFound).WithMessage("خط دیالوگ پیدا نشد")
	}

	transcript := strings.TrimSpace(textInput)
	if localAudioPath != "" {
		if s.transcriber == nil {
			return CheckpointCheckResult{}, richerror.New(op).WithMessage("سرویس تشخیص گفتار در دسترس نیست")
		}
		tr, terr := s.transcriber.TranscribeOnly(ctx, localAudioPath)
		if terr != nil || strings.TrimSpace(tr) == "" {
			return CheckpointCheckResult{
				Transcript:       "",
				ContentCorrect:   false,
				TargetPhraseUsed: false,
				FeedbackFA:       "صدایت واضح شنیده نشد؛ لطفاً یک بار دیگر بگو.",
			}, nil
		}
		transcript = strings.TrimSpace(tr)
	}
	if transcript == "" {
		return CheckpointCheckResult{}, richerror.New(op).WithKind(richerror.KindInvalid).WithMessage("متن یا صدا الزامی است")
	}

	var acceptable []string
	for _, ex := range targetLine.Exercises {
		if ex.Type == "voice_response" {
			acceptable = append(acceptable, ex.AcceptableVariations...)
			if ex.ExpectedAnswer != "" {
				acceptable = append(acceptable, ex.ExpectedAnswer)
			}
		}
	}
	if len(acceptable) == 0 {
		acceptable = append(acceptable, targetLine.Text)
	}

	eval, err := s.ai.EvaluateVideoCheckpointVoice(ctx, targetLine.TargetPhrase, targetLine.TargetPattern, acceptable, transcript)
	if err != nil {
		return CheckpointCheckResult{}, richerror.New(op).WithErr(err)
	}
	return CheckpointCheckResult{
		Transcript:       transcript,
		ContentCorrect:   eval.ContentCorrect,
		TargetPhraseUsed: eval.TargetPhraseUsed,
		FeedbackFA:       eval.FeedbackFA,
	}, nil
}

// AdminDetectLines صدای ویدیوی آپلودشده را جدا و با Groq تکه‌تکه (با زمان‌بندی)
// رونویسی می‌کند تا ادمین مجبور نباشد شروع/پایان هر دیالوگ را دستی بزند.
// گوینده‌ها خالی می‌مانند (با «تکمیل با AI» یا دستی پر می‌شوند).
func (s *Service) AdminDetectLines(ctx context.Context, videoURL string) ([]Line, error) {
	const op = "videoclip.AdminDetectLines"
	if s.groq == nil || !s.groq.Enabled() {
		return nil, richerror.New(op).WithMessage("برای تشخیص خودکار دیالوگ، کلید Groq (GROQ_API_KEY) را در تنظیمات وارد کن").WithKind(richerror.KindInvalid)
	}

	videoPath, cleanup, err := s.localVideo(ctx, videoURL)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithMessage("فایل ویدیو در دسترس نیست").WithKind(richerror.KindInvalid)
	}
	defer cleanup()

	wavPath, err := audio.ToWAV16kMonoMax(ctx, videoPath, maxDetectSeconds)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithMessage("جدا کردن صدای ویدیو ناموفق بود")
	}
	defer os.Remove(wavPath)

	segs, err := s.groq.TranscribeSegments(ctx, wavPath)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithMessage("تشخیص دیالوگ‌ها ناموفق بود، دوباره امتحان کن")
	}
	lines := make([]Line, 0, len(segs))
	for i, sg := range segs {
		start, end := int(sg.Start*1000), int(sg.End*1000)
		if end <= start {
			end = start + 500
		}
		lines = append(lines, Line{Position: i, Text: sg.Text, StartMs: start, EndMs: end})
	}
	return lines, nil
}

// localVideo مسیر دیسکی فایل ویدیو را برمی‌گرداند: فایل‌های خودمان از store
// (دیسک محلی یا object storage)، و هر آدرس دیگر با دانلود موقت.
func (s *Service) localVideo(ctx context.Context, videoURL string) (string, func(), error) {
	videoURL = strings.TrimSpace(videoURL)
	if videoURL == "" {
		return "", nil, fmt.Errorf("empty video url")
	}
	if p, cleanup, err := s.store.Open(ctx, path.Base(videoURL)); err == nil {
		if _, statErr := os.Stat(p); statErr == nil {
			return p, cleanup, nil
		}
		cleanup()
	}
	if !strings.HasPrefix(videoURL, "http://") && !strings.HasPrefix(videoURL, "https://") {
		return "", nil, fmt.Errorf("video not found in store: %s", videoURL)
	}

	dctx, cancel := context.WithTimeout(ctx, 2*time.Minute)
	defer cancel()
	req, err := http.NewRequestWithContext(dctx, http.MethodGet, videoURL, nil)
	if err != nil {
		return "", nil, err
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return "", nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return "", nil, fmt.Errorf("download video: status %d", resp.StatusCode)
	}
	tmp, err := os.CreateTemp("", "clip-*"+filepath.Ext(path.Base(videoURL)))
	if err != nil {
		return "", nil, err
	}
	if _, err := io.Copy(tmp, io.LimitReader(resp.Body, MaxVideoSize)); err != nil {
		tmp.Close()
		os.Remove(tmp.Name())
		return "", nil, err
	}
	tmp.Close()
	return tmp.Name(), func() { os.Remove(tmp.Name()) }, nil
}

// AdminComplete گوینده‌ی خطوط بی‌گوینده، ترجمه‌ی فارسی و سؤال‌های فهم را با AI
// پیشنهاد می‌دهد (چیزی ذخیره نمی‌کند؛ ادمین بررسی و ذخیره می‌کند).
func (s *Service) AdminComplete(ctx context.Context, title, descriptionFa, level string, lines []Line) (aiservice.VideoClipCompletion, error) {
	const op = "videoclip.AdminComplete"
	if len(lines) == 0 {
		return aiservice.VideoClipCompletion{}, richerror.New(op).WithMessage("اول دیالوگ‌ها را اضافه کن").WithKind(richerror.KindInvalid)
	}
	drafts := make([]aiservice.VideoClipLineDraft, 0, len(lines))
	for _, l := range lines {
		drafts = append(drafts, aiservice.VideoClipLineDraft{Speaker: l.Speaker, Text: l.Text})
	}
	res, err := s.ai.CompleteVideoClip(ctx, title, descriptionFa, level, drafts)
	if err != nil {
		return aiservice.VideoClipCompletion{}, richerror.New(op).WithErr(err).WithMessage("تکمیل با AI ناموفق بود، دوباره امتحان کن")
	}
	return res, nil
}

// ---------- آپلود ویدیو ----------

// MaxVideoSize سقف حجم ویدیوی کلیپ. کلیپ‌ها ۱۵ ثانیه تا ۲ دقیقه‌اند؛ 720p
// با بیت‌ریت معمول زیر ۴۰ مگابایت می‌ماند.
const MaxVideoSize = 80 << 20

var videoContentTypeByExt = map[string]string{
	".mp4":  "video/mp4",
	".m4v":  "video/mp4",
	".mov":  "video/quicktime",
	".webm": "video/webm",
}

// SaveVideo فایل ویدیو را ذخیره و URL عمومی‌اش را برمی‌گرداند.
func (s *Service) SaveVideo(ctx context.Context, originalName string, size int64, r io.Reader) (string, error) {
	const op = "videoclip.SaveVideo"
	if size > MaxVideoSize {
		return "", richerror.New(op).WithMessage("حجم ویدیو نباید بیشتر از ۸۰ مگابایت باشد").WithKind(richerror.KindInvalid)
	}
	ext := strings.ToLower(filepath.Ext(originalName))
	ct, ok := videoContentTypeByExt[ext]
	if !ok {
		return "", richerror.New(op).WithMessage("فرمت ویدیو مجاز نیست. مجاز: mp4, mov, webm").WithKind(richerror.KindInvalid)
	}
	data, err := io.ReadAll(io.LimitReader(r, MaxVideoSize+1))
	if err != nil {
		return "", richerror.New(op).WithErr(err).WithMessage("خطا در خواندن فایل")
	}
	url, err := s.store.Save(ctx, uuid.NewString()+ext, data, ct)
	if err != nil {
		return "", richerror.New(op).WithErr(err).WithMessage("خطا در ذخیره‌ی ویدیو")
	}
	return url, nil
}
