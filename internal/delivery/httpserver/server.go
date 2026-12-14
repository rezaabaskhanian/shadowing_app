package httpserver

import (
	"context"
	"os"
	"strings"

	"shadowing-backend/internal/config"
	"shadowing-backend/internal/pkg/filestore"

	adminhandler "shadowing-backend/internal/delivery/httpserver/admin"
	aiconversationhandler "shadowing-backend/internal/delivery/httpserver/aiconversation"
	analyticshandler "shadowing-backend/internal/delivery/httpserver/analytics"
	assessmenthandler "shadowing-backend/internal/delivery/httpserver/assessment"
	freespeechhandler "shadowing-backend/internal/delivery/httpserver/freespeech"
	habithandler "shadowing-backend/internal/delivery/httpserver/habit"
	leitnerhandler "shadowing-backend/internal/delivery/httpserver/leitner"

	coursehandler "shadowing-backend/internal/delivery/httpserver/course"
	coachhandler "shadowing-backend/internal/delivery/httpserver/coach"
	interviewhandler "shadowing-backend/internal/delivery/httpserver/interview"
	landinghandler "shadowing-backend/internal/delivery/httpserver/landing"
	learninghandler "shadowing-backend/internal/delivery/httpserver/learning"
	libraryhandler "shadowing-backend/internal/delivery/httpserver/library"
	missionhandler "shadowing-backend/internal/delivery/httpserver/mission"
	pathhandler "shadowing-backend/internal/delivery/httpserver/path"
	podcasthandler "shadowing-backend/internal/delivery/httpserver/podcast"
	progresshandler "shadowing-backend/internal/delivery/httpserver/progress"
	realtimepochandler "shadowing-backend/internal/delivery/httpserver/realtimepoc"
	shadowinghandler "shadowing-backend/internal/delivery/httpserver/shadowing"
	songhandler "shadowing-backend/internal/delivery/httpserver/song"
	speakinglessonhandler "shadowing-backend/internal/delivery/httpserver/speakinglesson"
	specialtyhandler "shadowing-backend/internal/delivery/httpserver/specialty"
	topicspeakinghandler "shadowing-backend/internal/delivery/httpserver/topicspeaking"
	userhandler "shadowing-backend/internal/delivery/httpserver/user"
	verbhandler "shadowing-backend/internal/delivery/httpserver/verb"
	videocliphandler "shadowing-backend/internal/delivery/httpserver/videoclip"
	writinghandler "shadowing-backend/internal/delivery/httpserver/writing"

	// adminservice "shadowing-backend/internal/service/admin"

	adminbotservice "shadowing-backend/internal/service/adminbot"
	aiservice "shadowing-backend/internal/service/ai"
	aiaccessservice "shadowing-backend/internal/service/aiaccess"
	aiconversationservice "shadowing-backend/internal/service/aiconversation"
	analyticsservice "shadowing-backend/internal/service/analytics"
	assessmentservice "shadowing-backend/internal/service/assessment"
	authservice "shadowing-backend/internal/service/auth"
	billingservice "shadowing-backend/internal/service/billing"
	coachservice "shadowing-backend/internal/service/coach"
	feedbackservice "shadowing-backend/internal/service/feedback"
	freespeechservice "shadowing-backend/internal/service/freespeech"
	habitservice "shadowing-backend/internal/service/habit"
	interviewservice "shadowing-backend/internal/service/interview"
	landingservice "shadowing-backend/internal/service/landing"
	learningservice "shadowing-backend/internal/service/learning"
	leitnerservice "shadowing-backend/internal/service/leitner"
	missionservice "shadowing-backend/internal/service/mission"
	notificationservice "shadowing-backend/internal/service/notification"
	otpservice "shadowing-backend/internal/service/otp"
	progressservice "shadowing-backend/internal/service/progress"
	speakinglessonservice "shadowing-backend/internal/service/speakinglesson"
	proxyservice "shadowing-backend/internal/service/proxy"
	settingsservice "shadowing-backend/internal/service/settings"
	shadowingservice "shadowing-backend/internal/service/shadowing"
	specialtyservice "shadowing-backend/internal/service/specialty"
	submissionservice "shadowing-backend/internal/service/submission"
	subscriptionservice "shadowing-backend/internal/service/subscription"
	"shadowing-backend/internal/service/cinematicreel"
	"shadowing-backend/internal/service/customscene"
	dictionaryservice "shadowing-backend/internal/service/dictionary"
	"shadowing-backend/internal/service/instagrampost"
	"shadowing-backend/internal/service/speecheval"
	"shadowing-backend/internal/service/telegramchannel"
	tokentopupservice "shadowing-backend/internal/service/tokentopup"
	topicspeakingservice "shadowing-backend/internal/service/topicspeaking"
	topicsuggestionservice "shadowing-backend/internal/service/topicsuggestion"
	ttsservice "shadowing-backend/internal/service/tts"
	verbservice "shadowing-backend/internal/service/verb"
	videoclipservice "shadowing-backend/internal/service/videoclip"

	"fmt"
	courseservice "shadowing-backend/internal/service/course"
	libraryservice "shadowing-backend/internal/service/library"
	pathservice "shadowing-backend/internal/service/path"
	podcastservice "shadowing-backend/internal/service/podcast"
	songservice "shadowing-backend/internal/service/song"
	userservice "shadowing-backend/internal/service/user"
	writingservice "shadowing-backend/internal/service/writing"

	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"
)

// مسیر ذخیره‌سازی فایل‌های آپلودشده و پیشوند عمومی سرو آن‌ها
const (
	uploadDir     = "uploads"
	uploadURLPath = "/uploads"
)

type Service struct {
	cfg         config.Config
	userHandler userhandler.Handler

	learningHandler learninghandler.Handler

	shadowingHandler shadowinghandler.Handler

	progressHndler progresshandler.Handler

	adminHandler adminhandler.Handler

	assessmentHandler assessmenthandler.Handler

	missionHandler missionhandler.Handler

	aiConversationHandler aiconversationhandler.Handler

	freeSpeechHandler freespeechhandler.Handler

	habitHandler habithandler.Handler

	leitnerHandler leitnerhandler.Handler

	landingHandler landinghandler.Handler

	realtimePoCHandler realtimepochandler.Handler
	verbHandler        verbhandler.Handler
	analyticsHandler   analyticshandler.Handler

	topicSpeakingHandler topicspeakinghandler.Handler
	interviewHandler     interviewhandler.Handler
	specialtyHandler     specialtyhandler.Handler
	videoClipHandler     videocliphandler.Handler
	podcastHandler       podcasthandler.Handler
	songHandler          songhandler.Handler
	courseHandler        coursehandler.Handler
	pathHandler          pathhandler.Handler
	writingHandler       writinghandler.Handler
	libraryHandler        libraryhandler.Handler
	coachHandler          coachhandler.Handler
	speakingLessonHandler speakinglessonhandler.Handler
}

func New(cfg config.Config, userSvc userservice.Service,
	authSvc authservice.Service, authConfig authservice.Config,
	learningSvc learningservice.Service,
	shadowingSvc shadowingservice.Service,
	progressSvc progressservice.Service,
	settingsSvc *settingsservice.Service,
	notificationSvc notificationservice.Service,
	submissionSvc submissionservice.Service,
	subscriptionSvc subscriptionservice.Service,
	topicSuggestionSvc topicsuggestionservice.Service,
	feedbackSvc feedbackservice.Service,
	habitSvc habitservice.Service,
	billingSvc billingservice.Service,
	leitnerSvc leitnerservice.Service,
	otpSvc otpservice.Service,
	landingSvc landingservice.Service,
	assessmentSvc *assessmentservice.Service,
	missionSvc *missionservice.Service,
	aiConversationSvc *aiconversationservice.Service,
	freeSpeechSvc *freespeechservice.Service,
	aiAccessSvc *aiaccessservice.Service,
	tokenTopupSvc tokentopupservice.Service,
	verbSvc *verbservice.Service,
	analyticsSvc analyticsservice.Service,
	topicSpeakingSvc *topicspeakingservice.Service,
	videoClipSvc *videoclipservice.Service,
	writingSvc *writingservice.Service,
	courseSvc *courseservice.Service,
	podcastSvc *podcastservice.Service,
	librarySvc *libraryservice.Service,
	pathSvc *pathservice.Service,
	adminBot *adminbotservice.Service,
	interviewSvc *interviewservice.Service,
	specialtySvc *specialtyservice.Service,
	songSvc *songservice.Service,
	coachSvc *coachservice.Service,
	dictionarySvc *dictionaryservice.Service,
	speakingLessonSvc *speakinglessonservice.Service,
) Service {

	// store محلِ ذخیره‌ی فایل‌های عمومی/دائمی (تصویر صحنه، صدای آپلودیِ ادمین،
	// صدای TTS گفتگوی AI) است — دیسکِ محلی مگر OBJECT_STORAGE_* تنظیم شده
	// باشد (نگاه کنید به filestore.New). خطا فقط وقتی برمی‌گردد که object
	// storage تنظیم شده ولی کلاینتش ساخته نشود؛ دیسکِ محلی هیچ‌وقت خطا نمی‌دهد.
	store, err := filestore.New(uploadDir, uploadURLPath)
	if err != nil {
		fmt.Println("warning: object storage init failed, falling back is not possible:", err)
	}

	telegramChannelSvc := telegramchannel.New(settingsSvc)
	go telegramChannelSvc.StartScheduler(context.Background())

	instagramPostSvc := instagrampost.New()
	cinematicReelSvc := cinematicreel.New(settingsSvc, store)

	var customTranscriber speecheval.LongTranscriber
	if whisperURL := os.Getenv("WHISPER_URL"); whisperURL != "" {
		customTranscriber = speecheval.NewWhisperEvaluator(whisperURL)
	}
	customSceneSvc := customscene.New(
		learningSvc,
		aiservice.New(settingsSvc),
		ttsservice.New(settingsSvc),
		store,
		customTranscriber,
	)

	return Service{cfg: cfg,
		userHandler: userhandler.New(userSvc, authSvc, notificationSvc, otpSvc, authConfig, cfg.Auth.SignKey),
		learningHandler: learninghandler.New(
			learningSvc, submissionSvc, subscriptionSvc, topicSuggestionSvc, feedbackSvc, billingSvc, &progressSvc, authSvc, authConfig, store, aiAccessSvc, tokenTopupSvc, assessmentSvc, pathSvc,
		).WithCustomScene(customSceneSvc).WithDictionary(dictionarySvc),

		shadowingHandler: shadowinghandler.New(shadowingSvc, authSvc, authConfig, uploadDir),

		progressHndler: progresshandler.New(progressSvc, authSvc, authConfig),

		adminHandler: adminhandler.New(
			learningSvc,
			assessmentSvc,
			aiservice.New(settingsSvc),
			aiAccessSvc,
			tokenTopupSvc,
			ttsservice.New(settingsSvc),
			proxyservice.New(settingsSvc),
			settingsSvc,
			notificationSvc,
			submissionSvc,
			subscriptionSvc,
			topicSuggestionSvc,
			userSvc,
			landingSvc,
			feedbackSvc,
			authSvc, authConfig, store,
			verbSvc,
			adminBot,
		).WithTelegramChannel(telegramChannelSvc).WithInstagramPost(&instagramPostSvc).WithCinematicReel(cinematicReelSvc).WithHabit(&habitSvc),

		verbHandler: verbhandler.New(verbSvc, authSvc, authConfig, uploadDir),

		assessmentHandler: assessmenthandler.New(assessmentSvc, authSvc, authConfig, uploadDir),

		missionHandler: missionhandler.New(missionSvc, authSvc, authConfig),

		aiConversationHandler: aiconversationhandler.New(aiConversationSvc, authSvc, authConfig, uploadDir),

		freeSpeechHandler: freespeechhandler.New(freeSpeechSvc, authSvc, authConfig, uploadDir),

		habitHandler: habithandler.New(habitSvc, authSvc, authConfig, uploadDir),

		leitnerHandler: leitnerhandler.New(leitnerSvc, authSvc, authConfig),

		landingHandler: landinghandler.New(landingSvc),

		realtimePoCHandler: realtimepochandler.New(settingsSvc, authSvc, authConfig),

		analyticsHandler: analyticshandler.New(analyticsSvc, authSvc, authConfig),

		topicSpeakingHandler: topicspeakinghandler.New(topicSpeakingSvc, authSvc, authConfig, uploadDir),
		interviewHandler:     interviewhandler.New(interviewSvc, authSvc, authConfig, uploadDir),
		specialtyHandler:     specialtyhandler.New(specialtySvc, interviewSvc, authSvc, authConfig),
		videoClipHandler:     videocliphandler.New(videoClipSvc, authSvc, authConfig),
		podcastHandler:       podcasthandler.New(podcastSvc, authSvc, authConfig),
		songHandler:          songhandler.New(songSvc, authSvc, authConfig),
		courseHandler:        coursehandler.New(courseSvc, authSvc, authConfig),
		pathHandler:          pathhandler.New(pathSvc, authSvc, authConfig),
		writingHandler:       writinghandler.New(writingSvc, authSvc, authConfig),
		libraryHandler:        libraryhandler.New(librarySvc, authSvc, authConfig),
		coachHandler:          coachhandler.New(coachSvc, authSvc, authConfig),
		speakingLessonHandler: speakinglessonhandler.New(speakingLessonSvc, authSvc, authConfig, uploadDir),
	}
}

// allowedOrigins reads CORS origins from ALLOWED_ORIGINS (comma-separated),
// falling back to local dev origins when unset.
func allowedOrigins() []string {
	raw := os.Getenv("ALLOWED_ORIGINS")
	if raw == "" {
		return []string{
			"http://localhost:3000",
			"http://localhost:3001",
		}
	}

	origins := make([]string, 0)
	for _, origin := range strings.Split(raw, ",") {
		if origin = strings.TrimSpace(origin); origin != "" {
			origins = append(origins, origin)
		}
	}
	return origins
}

func (s Service) Server() {

	e := echo.New()

	// for debug error

	e.Use(middleware.CORSWithConfig(middleware.CORSConfig{
		AllowOrigins: allowedOrigins(),
		AllowMethods: []string{
			echo.GET,
			echo.POST,
			echo.PUT,
			echo.PATCH, // بدون این preflightِ PATCH (مثل تغییر ترتیب صحنه) رد می‌شود → «Failed to fetch»
			echo.DELETE,
			echo.OPTIONS,
		},
		AllowHeaders: []string{
			echo.HeaderOrigin,
			echo.HeaderContentType,
			echo.HeaderAccept,
			echo.HeaderAuthorization,
		},
		AllowCredentials: true,
	}))

	e.Use(middleware.Logger())

	e.Use(middleware.Recover())

	// e.GET("/Health", s.health)

	s.userHandler.SetUserRoutes(e)
	s.learningHandler.SetLearningRoutes(e)

	// روت‌های عمومی صحنه برای اپ موبایل (فقط خواندن)
	s.learningHandler.SetPublicSceneRoutes(e)

	s.shadowingHandler.SetShadowingRoutes(e)

	s.progressHndler.SetProgressRoutes(e)

	s.adminHandler.SetAdminRoutes(e)

	s.assessmentHandler.SetAssessmentRoutes(e)
	s.missionHandler.SetMissionRoutes(e)
	s.aiConversationHandler.SetAIConversationRoutes(e)

	s.freeSpeechHandler.SetFreeSpeechRoutes(e)

	s.habitHandler.SetHabitRoutes(e)

	s.leitnerHandler.SetLeitnerRoutes(e)

	// محتوای عمومی صفحه‌ی معرفی (www.lingoflow.ir) — بدون احراز هویت
	s.landingHandler.SetPublicLandingRoutes(e)

	// PoC موقتِ معماری Realtime Voice — نگاه کنید به realtimepoc.Handler
	s.realtimePoCHandler.SetRealtimePoCRoutes(e)
	s.verbHandler.SetVerbRoutes(e)

	// آنالیتیکس اپ (ثبت رویداد عمومی + گزارش «آمار» ادمین)
	s.analyticsHandler.SetAnalyticsRoutes(e)

	// صحبت ۱ تا ۲ دقیقه‌ای درباره‌ی یک موضوع (اپ + مدیریت موضوع‌ها در پنل)
	s.topicSpeakingHandler.SetTopicSpeakingRoutes(e)

	// «مصاحبه‌ی شبیه‌سازی‌شده»، «زبان تخصصی» و /v1/app-config (کلیدهای روشن/خاموش بخش‌ها)
	s.interviewHandler.SetInterviewRoutes(e)
	s.specialtyHandler.SetSpecialtyRoutes(e)

	// تمرین با ویدیو: کلیپ‌ها + جای شخصیت حرف زدن (اپ) و مدیریت کلیپ‌ها (پنل)
	s.videoClipHandler.SetVideoClipRoutes(e)

	// «پادکست» (گفتگوی دو مجری با متن هم‌زمان؛ صدا در پس‌زمینه) — ببینید podcastservice.
	s.podcastHandler.SetPodcastRoutes(e)
	s.songHandler.SetSongRoutes(e)

	// «دوره‌ی شروع» برای مبتدی‌مبتدی‌ها (فصل ← درس ← کارت) — ببینید courseservice.
	s.courseHandler.SetCourseRoutes(e)

	// «مسیر آموزشی» اختیاری هفتگی + Checkpoint — ببینید pathservice.
	s.pathHandler.SetPathRoutes(e)

	// «تمرین نوشتن» (داستان کوتاه + تصحیح با AI) — ببینید writingservice.
	s.writingHandler.SetWritingRoutes(e)

	// «کتابخانه‌ی محتوا» و «اصطلاحات» پنل ادمین — ببینید libraryservice.
	s.libraryHandler.SetLibraryRoutes(e)

	// «مربی هوشمند مسیر» (Personal AI Coach Harness)
	s.coachHandler.SetCoachRoutes(e)

	// «درس تعاملی Speak-Method» برای هر صحنه (Learn → Practice → Apply)
	s.speakingLessonHandler.SetSpeakingLessonRoutes(e)

	// سرو استاتیک فایل‌های آپلودشده (تصاویر و صداها، مثلاً /uploads/xxx.png)
	e.Static(uploadURLPath, uploadDir)

	e.Logger.Fatal(e.Start(fmt.Sprintf(":%d", s.cfg.HttpServer.Port)))

}
