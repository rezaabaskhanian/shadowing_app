package coachhandler

import (
	"net/http"

	"shadowing-backend/internal/delivery/middlware"
	"shadowing-backend/internal/pkg/claims"
	authservice "shadowing-backend/internal/service/auth"
	coachservice "shadowing-backend/internal/service/coach"

	"github.com/labstack/echo/v4"
)

type Handler struct {
	svc        *coachservice.Service
	authSvc    authservice.Service
	authConfig authservice.Config
}

func New(svc *coachservice.Service, authSvc authservice.Service, authConfig authservice.Config) Handler {
	return Handler{svc: svc, authSvc: authSvc, authConfig: authConfig}
}

func (h Handler) SetCoachRoutes(e *echo.Echo) {
	g := e.Group("/v1/coach", middlware.Auth(h.authSvc, h.authConfig))
	g.GET("/brief", h.Brief)
	g.POST("/ask", h.Ask)
}

func (h Handler) Brief(c echo.Context) error {
	userClaims, err := claims.GetClaims(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, echo.Map{"message": "لطفاً وارد حساب شوید"})
	}
	res := h.svc.GetDailyBrief(c.Request().Context(), userClaims.UserID)
	return c.JSON(http.StatusOK, res)
}

func (h Handler) Ask(c echo.Context) error {
	userClaims, err := claims.GetClaims(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, echo.Map{"message": "لطفاً وارد حساب شوید"})
	}
	var req struct {
		Message string `json:"message"`
	}
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, echo.Map{"message": "درخواست نامعتبر است"})
	}
	res := h.svc.AskCoach(c.Request().Context(), userClaims.UserID, req.Message)
	return c.JSON(http.StatusOK, res)
}
