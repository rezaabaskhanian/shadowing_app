package adminhandler

import (
	"shadowing-backend/internal/delivery/middlware"

	"github.com/labstack/echo/v4"
)

// SetAdminRoutes روت‌های API پنل ادمین را ثبت می‌کند.
//
// همه‌ی روت‌ها پشت احراز هویت JWT + نقش «admin» هستند:
// ابتدا Auth توکن را اعتبارسنجی می‌کند، سپس AdminOnly نقش را بررسی می‌کند.
func (h Handler) SetAdminRoutes(e *echo.Echo) {
	g := e.Group("/v1/admin",
		middlware.Auth(h.authSvc, h.authConfig),
		middlware.AdminOnly,
	)

	// آپلود فایل‌ها
	g.POST("/upload", h.UploadImage)       // تصویر پس‌زمینه صحنه
	g.POST("/upload-audio", h.UploadAudio) // صدای دیالوگ

	// تولید محتوای صحنه / صدای دیالوگ با هوش مصنوعی (مکملِ ساخت دستی؛ چیزی ذخیره نمی‌کند)
	g.POST("/generate-scene", h.GenerateScene)
	g.POST("/generate-audio", h.GenerateAudio)
	g.GET("/tts-voices", h.ListTTSVoices)

	// تنظیمات (کلیدهای API و ...) — قابل تغییر بدون ری‌استارت سرور
	g.GET("/settings", h.GetSettings)
	g.PUT("/settings", h.UpdateSetting)

	// پراکسی خروجی (vless) برای دور زدن بلاک جغرافیایی سرویس‌های هوش مصنوعی
	g.GET("/proxy/status", h.ProxyStatus)
	g.POST("/proxy/connect", h.ConnectProxy)

	// نوتیفیکیشن‌ها: آمار، ارسال پیام همگانی، تاریخچه
	g.GET("/notifications/stats", h.NotificationStats)
	g.POST("/notifications/broadcast", h.SendBroadcast)
	g.GET("/notifications/broadcasts", h.ListBroadcasts)

	// مدیریت صحنه‌ها، هات‌اسپات‌ها و دیالوگ‌ها
	g.POST("/scenes", h.CreateScene)
	g.GET("/scenes", h.ListScenes)
	g.GET("/scenes/:sceneID", h.GetScene)
	g.PUT("/scenes/:sceneID", h.UpdateScene)
	g.PATCH("/scenes/:sceneID/order", h.UpdateSceneOrder)
	g.PATCH("/scenes/:sceneID/difficulty", h.UpdateSceneDifficulty)
	g.PATCH("/scenes/:sceneID/text-fixes", h.FixSceneText)
	g.DELETE("/scenes/:sceneID", h.DeleteScene)
	g.POST("/scenes/:sceneID/fill-audio", h.FillSceneAudio)

	// آیتم‌های تست تعیین سطح (intro/situational/shadow)
	g.POST("/assessment-items", h.CreateAssessmentItem)
	g.GET("/assessment-items", h.ListAssessmentItems)
	g.PUT("/assessment-items/:id", h.UpdateAssessmentItem)
	g.DELETE("/assessment-items/:id", h.DeleteAssessmentItem)

	// بررسی پیشنهادهای صحنه‌ی کاربران
	g.GET("/scene-submissions", h.ListSceneSubmissions)
	g.GET("/scene-submissions/:id", h.GetSceneSubmission)
	g.POST("/scene-submissions/:id/approve", h.ApproveSceneSubmission)
	g.POST("/scene-submissions/:id/reject", h.RejectSceneSubmission)

	// پیشنهادات و انتقادات کاربران (درج اپ موبایل)
	g.GET("/feedbacks", h.ListFeedbacks)
	g.POST("/feedbacks/:id/reply", h.ReplyFeedback)
	g.POST("/bot/test", h.TestAdminBot)

	// کانال تلگرام (ارسال خودکار صبحگاهی و دستی)
	g.GET("/telegram-channel", h.GetTelegramChannel)
	g.POST("/telegram-channel/test", h.TestTelegramChannel)
	g.POST("/telegram-channel/send-now", h.SendTelegramChannelNow)
	g.GET("/telegram-channel/preview", h.PreviewTelegramChannel)

	// پست اینستاگرام (کارت‌های اسلایدی، کپشن و هشتگ‌ها)
	g.GET("/instagram-post", h.GetInstagramPost)
	g.GET("/instagram-post/lessons", h.ListInstagramLessons)
	g.POST("/instagram-post/custom", h.BuildCustomInstagramPost)

	// ریلز سینمایی با هوش مصنوعی (فاز ۱ - تست Proof of Concept)
	g.POST("/cinematic-reels/poc/start", h.StartCinematicPoc)
	g.GET("/cinematic-reels/poc/status", h.GetCinematicPocStatus)

	// بررسی پیشنهادهای موضوع کاربران
	g.GET("/topic-suggestions", h.ListTopicSuggestions)
	g.GET("/topic-suggestions/:id", h.GetTopicSuggestion)
	g.POST("/topic-suggestions/:id/approve", h.ApproveTopicSuggestion)
	g.POST("/topic-suggestions/:id/reject", h.RejectTopicSuggestion)

	// طرح‌های اشتراک و فعال‌سازی دستی
	g.GET("/subscription-plans", h.ListSubscriptionPlans)
	g.POST("/subscription-plans", h.CreateSubscriptionPlan)
	g.DELETE("/subscription-plans/:id", h.DeleteSubscriptionPlan)
	g.POST("/subscriptions/grant", h.GrantSubscription)
	g.GET("/subscriptions/revenue-stats", h.RevenueStats)

	// هزینه‌ی دلاریِ واقعیِ مصرفِ AI (بر اساس توکنِ واقعی × قیمتِ AI_TOKEN_PRICING)
	g.GET("/ai-usage-report", h.AIUsageReport)

	// طرح‌های تاپ‌آپِ توکن (خریدِ مصرفی، جدا از اشتراک)
	g.GET("/token-topup-plans", h.ListTokenTopupPlans)
	g.POST("/token-topup-plans", h.CreateTokenTopupPlan)
	g.DELETE("/token-topup-plans/:id", h.DeleteTokenTopupPlan)

	// لیست کاربرها + خلاصه‌ی فعالیتشون
	g.GET("/users", h.ListUsers)
	// تغییر نقش کاربر (ارتقا به ادمین یا برگرداندن به کاربر عادی)
	g.PUT("/users/:id/role", h.UpdateUserRole)

	// محتوای صفحه‌ی معرفی (landing, www.lingoflow.ir): بخش‌ها + عکس‌هاشون
	g.GET("/landing-sections", h.ListLandingSections)
	g.POST("/landing-sections", h.CreateLandingSection)
	g.PUT("/landing-sections/:id", h.UpdateLandingSection)
	g.DELETE("/landing-sections/:id", h.DeleteLandingSection)
	g.POST("/landing-sections/:id/images", h.AddLandingSectionImage)
	g.DELETE("/landing-sections/:id/images/:imageID", h.DeleteLandingSectionImage)

	// تنظیمات کلی صفحه‌ی معرفی (هیرو، دکمه‌های دانلود، بنر پایانی)
	g.GET("/landing-settings", h.GetLandingSettings)
	g.PUT("/landing-settings", h.UpdateLandingSettings)

	// آیتم‌های «چرا LingoFlow» (kind=feature) و «چطور کار می‌کنه» (kind=step)
	g.GET("/landing-highlights/:kind", h.ListLandingHighlights)
	g.POST("/landing-highlights/:kind", h.CreateLandingHighlight)
	g.PUT("/landing-highlights/:kind/:id", h.UpdateLandingHighlight)
	g.DELETE("/landing-highlights/:kind/:id", h.DeleteLandingHighlight)

	// سوالات متداول
	g.GET("/landing-faqs", h.ListLandingFAQs)
	g.POST("/landing-faqs", h.CreateLandingFAQ)
	g.PUT("/landing-faqs/:id", h.UpdateLandingFAQ)
	g.DELETE("/landing-faqs/:id", h.DeleteLandingFAQ)

	// موقعیت‌های واقعی (عادت زبانی): لیست + آپلود عکس و ویدیوی آموزشی ۲۰ ثانیه‌ای
	g.GET("/habit-activities", h.ListHabitActivities)
	g.PUT("/habit-activities/:id", h.UpdateHabitActivityMedia)
}
