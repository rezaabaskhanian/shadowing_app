package adminhandler

import (
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
)

// ListHabitActivities لیست تمام موقعیت‌های واقعی (عادت زبانی) را برای پنل ادمین برمی‌گرداند.
func (h Handler) ListHabitActivities(c echo.Context) error {
	if h.habitSvc == nil {
		return c.JSON(http.StatusServiceUnavailable, map[string]string{"error": "habit service unavailable"})
	}
	list, err := h.habitSvc.ListActivities(c.Request().Context())
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}
	return c.JSON(http.StatusOK, map[string]any{"activities": list})
}

// UpdateHabitActivityMedia تصویر و ویدیوی آموزشی ۲۰ ثانیه‌ای یک موقعیت واقعی را ذخیره می‌کند.
func (h Handler) UpdateHabitActivityMedia(c echo.Context) error {
	if h.habitSvc == nil {
		return c.JSON(http.StatusServiceUnavailable, map[string]string{"error": "habit service unavailable"})
	}
	id := c.Param("id")
	var body struct {
		ImageURL string `json:"image_url"`
		VideoURL string `json:"video_url"`
	}
	if err := c.Bind(&body); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "ورودی نامعتبر است"})
	}
	updated, err := h.habitSvc.UpdateActivityMedia(
		c.Request().Context(),
		id,
		strings.TrimSpace(body.ImageURL),
		strings.TrimSpace(body.VideoURL),
	)
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": err.Error()})
	}
	return c.JSON(http.StatusOK, updated)
}

