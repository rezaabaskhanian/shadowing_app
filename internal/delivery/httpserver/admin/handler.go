package adminhandler

import (
	"context"
	"shadowing-backend/internal/pkg/filestore"
	adminbotservice "shadowing-backend/internal/service/adminbot"
	aiservice "shadowing-backend/internal/service/ai"
	aiaccessservice "shadowing-backend/internal/service/aiaccess"
	assessmentservice "shadowing-backend/internal/service/assessment"
	authservice "shadowing-backend/internal/service/auth"
	feedbackservice "shadowing-backend/internal/service/feedback"
	habitservice "shadowing-backend/internal/service/habit"
	landingservice "shadowing-backend/internal/service/landing"
	learningservice "shadowing-backend/internal/service/learning"
	notificationservice "shadowing-backend/internal/service/notification"
	proxyservice "shadowing-backend/internal/service/proxy"
	settingsservice "shadowing-backend/internal/service/settings"
	submissionservice "shadowing-backend/internal/service/submission"
	subscriptionservice "shadowing-backend/internal/service/subscription"
	"shadowing-backend/internal/service/instagrampost"
	"shadowing-backend/internal/service/cinematicreel"
	"shadowing-backend/internal/service/telegramchannel"
	tokentopupservice "shadowing-backend/internal/service/tokentopup"
	topicsuggestionservice "shadowing-backend/internal/service/topicsuggestion"
	ttsservice "shadowing-backend/internal/service/tts"
	userservice "shadowing-backend/internal/service/user"
)

// Handler پنل ادمین را سرویس‌دهی می‌کند: آپلود تصویر/صدا و مدیریت صحنه‌ها/هات‌اسپات‌ها/دیالوگ‌ها
type Handler struct {
	learningSvc        learningservice.Service
	assessmentSvc      *assessmentservice.Service
	aiSvc              aiservice.Service
	aiAccessSvc        *aiaccessservice.Service
	tokenTopupSvc      tokentopupservice.Service
	ttsSvc             ttsservice.Service
	proxySvc           proxyservice.Service
	settingsSvc        *settingsservice.Service
	notificationSvc    notificationservice.Service
	submissionSvc      submissionservice.Service
	subscriptionSvc    subscriptionservice.Service
	topicSuggestionSvc topicsuggestionservice.Service
	userSvc            userservice.Service
	landingSvc         landingservice.Service
	feedbackSvc        feedbackservice.Service

	authSvc    authservice.Service
	authConfig authservice.Config

	// store محل ذخیره‌ی فایل‌های آپلودی/تولیدشده (تصویر/صدا) است — روی دیسکِ
	// محلی یا object storage، بسته به تنظیمِ OBJECT_STORAGE_* (filestore.New).
	store filestore.Store
	// verbSvc بعد از ساخت/ویرایش هر صحنه جمله‌های تازه‌اش را برای افعال
	// چندمعنایی جست‌وجو می‌کند (به صف بررسی ادمین اضافه می‌شوند).
	verbSvc sceneVerbScanner
	// adminBot ربات اعلان تلگرام/بله (پیام آزمایشی از پنل).
	adminBot *adminbotservice.Service
	// telegramChannelSvc ارسال خودکار صبحگاهی به کانال تلگرام
	telegramChannelSvc *telegramchannel.Service
	// instagramPostSvc تولید کارت‌های اسلایدی و محتوای پست اینستاگرام
	instagramPostSvc *instagrampost.Service
	// cinematicReelSvc تولید ریلز ویدیویی سینمایی هوش مصنوعی
	cinematicReelSvc *cinematicreel.Service
	// habitSvc مدیریت رسانه موقعیت‌های واقعی (عادت زبانی)
	habitSvc *habitservice.Service
}

func (h Handler) WithHabit(svc *habitservice.Service) Handler {
	h.habitSvc = svc
	return h
}

func (h Handler) WithTelegramChannel(svc *telegramchannel.Service) Handler {
	h.telegramChannelSvc = svc
	return h
}

func (h Handler) WithInstagramPost(svc *instagrampost.Service) Handler {
	h.instagramPostSvc = svc
	return h
}

func (h Handler) WithCinematicReel(svc *cinematicreel.Service) Handler {
	h.cinematicReelSvc = svc
	return h
}

type sceneVerbScanner interface {
	ScanScene(ctx context.Context, sceneID string)
}

// scanSceneVerbs در پس‌زمینه اجرا می‌شود تا ذخیره‌ی صحنه منتظر فراخوانی AI نماند.
func (h Handler) scanSceneVerbs(sceneID string) {
	if h.verbSvc == nil || sceneID == "" {
		return
	}
	go h.verbSvc.ScanScene(context.Background(), sceneID)
}

func New(
	learningSvc learningservice.Service,
	assessmentSvc *assessmentservice.Service,
	aiSvc aiservice.Service,
	aiAccessSvc *aiaccessservice.Service,
	tokenTopupSvc tokentopupservice.Service,
	ttsSvc ttsservice.Service,
	proxySvc proxyservice.Service,
	settingsSvc *settingsservice.Service,
	notificationSvc notificationservice.Service,
	submissionSvc submissionservice.Service,
	subscriptionSvc subscriptionservice.Service,
	topicSuggestionSvc topicsuggestionservice.Service,
	userSvc userservice.Service,
	landingSvc landingservice.Service,
	feedbackSvc feedbackservice.Service,
	authSvc authservice.Service,
	authConfig authservice.Config,
	store filestore.Store,
	verbSvc sceneVerbScanner,
	adminBot *adminbotservice.Service,
) Handler {
	return Handler{
		learningSvc:        learningSvc,
		assessmentSvc:      assessmentSvc,
		aiSvc:              aiSvc,
		aiAccessSvc:        aiAccessSvc,
		tokenTopupSvc:      tokenTopupSvc,
		ttsSvc:             ttsSvc,
		proxySvc:           proxySvc,
		settingsSvc:        settingsSvc,
		notificationSvc:    notificationSvc,
		submissionSvc:      submissionSvc,
		subscriptionSvc:    subscriptionSvc,
		topicSuggestionSvc: topicSuggestionSvc,
		userSvc:            userSvc,
		landingSvc:         landingSvc,
		feedbackSvc:        feedbackSvc,
		authSvc:            authSvc,
		authConfig:         authConfig,
		store:              store,
		verbSvc:            verbSvc,
		adminBot:           adminBot,
	}
}
