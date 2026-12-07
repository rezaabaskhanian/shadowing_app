package userhandler

import (
	"net/http"
	"shadowing-backend/internal/pkg/claims"
	"shadowing-backend/internal/service/user/dto"

	"github.com/labstack/echo/v4"
)

func (h Handler) GuestLogin(c echo.Context) error {
	var body struct {
		DeviceID string `json:"device_id"`
	}
	if err := c.Bind(&body); err != nil {
		return c.JSON(http.StatusBadRequest, echo.Map{"error": "درخواست نامعتبر است"})
	}
	resp, err := h.userSvc.GuestLogin(body.DeviceID)
	if err != nil {
		return c.JSON(http.StatusBadRequest, echo.Map{"error": err.Error()})
	}
	return c.JSON(http.StatusOK, resp)
}

func (h Handler) UpgradeGuest(c echo.Context) error {
	userClaims, err := claims.GetClaims(c)
	if err != nil || userClaims.UserID == "" {
		return c.JSON(http.StatusUnauthorized, echo.Map{"error": "احراز هویت نامعتبر است"})
	}
	var req dto.RegisterRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, echo.Map{"error": "درخواست نامعتبر است"})
	}
	resp, err := h.userSvc.UpgradeGuest(c.Request().Context(), userClaims.UserID, req)
	if err != nil {
		return c.JSON(http.StatusBadRequest, echo.Map{"error": err.Error()})
	}
	return c.JSON(http.StatusOK, resp)
}
