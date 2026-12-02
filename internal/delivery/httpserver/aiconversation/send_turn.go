package aiconversationhandler

import (
	"net/http"

	"shadowing-backend/internal/pkg/claims"
	"shadowing-backend/internal/pkg/errorhandling"
	"shadowing-backend/internal/pkg/upload"
	"shadowing-backend/internal/service/aiconversation/dto"

	"github.com/labstack/echo/v4"
)

// SendTurn - ارسال یک نوبت صوتی از کاربر (multipart: conversation_id + audio)
func (h *Handler) SendTurn(c echo.Context) error {
	userClaims, err := claims.GetClaims(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{
			"error":   "unauthorized",
			"message": "احراز هویت نامعتبر است",
		})
	}

	conversationID := c.FormValue("conversation_id")
	if conversationID == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error":   "conversation_id_required",
			"message": "conversation_id ارسال نشده است",
		})
	}

	fileHeader, ferr := c.FormFile("audio")
	if ferr != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error":   "audio_required",
			"message": "فایل صوتی ارسال نشده است",
		})
	}

	localPath, uerr := upload.SaveRecording(fileHeader, h.uploadDir)
	if uerr != nil {
		return errorhandling.ErrorHandling(uerr, c)
	}

	response, err := h.svc.SendTurn(c.Request().Context(), userClaims.UserID, conversationID, localPath)
	if err != nil {
		return errorhandling.ErrorHandling(err, c)
	}
	return c.JSON(http.StatusOK, response)
}

// SendTextTurn - ارسال یک جمله‌ی متنی از کاربر برای مشارکت مستقیم در صحنه
func (h *Handler) SendTextTurn(c echo.Context) error {
	userClaims, err := claims.GetClaims(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{
			"error":   "unauthorized",
			"message": "احراز هویت نامعتبر است",
		})
	}

	var req dto.SendTextTurnRequest
	if err := c.Bind(&req); err != nil || req.ConversationID == "" || req.Text == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"error":   "invalid_input",
			"message": "conversation_id و text الزامی هستند",
		})
	}

	response, err := h.svc.SendTextTurn(c.Request().Context(), userClaims.UserID, req.ConversationID, req.Text)
	if err != nil {
		return errorhandling.ErrorHandling(err, c)
	}
	return c.JSON(http.StatusOK, response)
}
