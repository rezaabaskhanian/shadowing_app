package learninghandler

import (
	"shadowing-backend/internal/pkg/filestore"
	aiaccessservice "shadowing-backend/internal/service/aiaccess"
	authservice "shadowing-backend/internal/service/auth"
	billingservice "shadowing-backend/internal/service/billing"
	"shadowing-backend/internal/service/customscene"
	dictionaryservice "shadowing-backend/internal/service/dictionary"
	feedbackservice "shadowing-backend/internal/service/feedback"
	learningservice "shadowing-backend/internal/service/learning"
	progressservice "shadowing-backend/internal/service/progress"
	submissionservice "shadowing-backend/internal/service/submission"
	subscriptionservice "shadowing-backend/internal/service/subscription"
	tokentopupservice "shadowing-backend/internal/service/tokentopup"
	topicsuggestionservice "shadowing-backend/internal/service/topicsuggestion"
)

type Handler struct {
	learningSvc        learningservice.Service
	submissionSvc      submissionservice.Service
	subscriptionSvc    subscriptionservice.Service
	topicSuggestionSvc topicsuggestionservice.Service
	feedbackSvc        feedbackservice.Service
	billingSvc         billingservice.Service
	progressSvc        *progressservice.Service
	aiAccessSvc        *aiaccessservice.Service
	tokenTopupSvc      tokentopupservice.Service
	profileSvc         speakingProfileGetter
	goalScenes         goalSceneChecker

	authSvc authservice.Service

	authConfig authservice.Config

	// store برای آپلود تصویر پیشنهاد صحنه توسط کاربر عادی
	store filestore.Store

	customSceneSvc customscene.Service
	dictionarySvc  *dictionaryservice.Service
}

func (h Handler) WithCustomScene(svc customscene.Service) Handler {
	h.customSceneSvc = svc
	return h
}

func (h Handler) WithDictionary(svc *dictionaryservice.Service) Handler {
	h.dictionarySvc = svc
	return h
}

func New(
	learningSvc learningservice.Service,
	submissionSvc submissionservice.Service,
	subscriptionSvc subscriptionservice.Service,
	topicSuggestionSvc topicsuggestionservice.Service,
	feedbackSvc feedbackservice.Service,
	billingSvc billingservice.Service,
	progressSvc *progressservice.Service,
	authSvc authservice.Service,
	authConfig authservice.Config,
	store filestore.Store,
	aiAccessSvc *aiaccessservice.Service,
	tokenTopupSvc tokentopupservice.Service,
	profileSvc speakingProfileGetter,
	goalScenes goalSceneChecker,
) Handler {
	return Handler{
		learningSvc:        learningSvc,
		submissionSvc:      submissionSvc,
		subscriptionSvc:    subscriptionSvc,
		topicSuggestionSvc: topicSuggestionSvc,
		feedbackSvc:        feedbackSvc,
		billingSvc:         billingSvc,
		progressSvc:        progressSvc,
		authSvc:            authSvc,
		authConfig:         authConfig,
		store:              store,
		aiAccessSvc:        aiAccessSvc,
		tokenTopupSvc:      tokenTopupSvc,
		profileSvc:         profileSvc,
		goalScenes:         goalScenes,
	}
}
