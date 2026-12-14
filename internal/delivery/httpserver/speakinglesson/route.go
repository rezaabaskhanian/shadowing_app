package speakinglessonhandler

import (
	"shadowing-backend/internal/delivery/middlware"

	"github.com/labstack/echo/v4"
)

func (h Handler) SetSpeakingLessonRoutes(e *echo.Echo) {
	group := e.Group("/v1/scenes/:id/speaking-lesson", middlware.Auth(h.authSvc, h.authConfig))
	group.GET("", h.GetLesson)
	group.POST("/practice-turn", h.PracticeTurn)
	group.POST("/progress", h.UpdateProgress)

	admin := e.Group("/v1/admin/scenes/:id/speaking-lesson", middlware.Auth(h.authSvc, h.authConfig), middlware.AdminOnly)
	admin.POST("/regenerate", h.AdminRegenerate)
}

