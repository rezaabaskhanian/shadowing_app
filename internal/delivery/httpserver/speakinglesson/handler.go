package speakinglessonhandler

import (
	"log/slog"
	"net/http"
	"strconv"
	"strings"

	"shadowing-backend/internal/domain/speakinglesson"
	"shadowing-backend/internal/pkg/claims"
	"shadowing-backend/internal/pkg/errorhandling"
	"shadowing-backend/internal/pkg/upload"
	authservice "shadowing-backend/internal/service/auth"
	speakinglessonservice "shadowing-backend/internal/service/speakinglesson"

	"github.com/labstack/echo/v4"
)

type Handler struct {
	svc        *speakinglessonservice.Service
	authSvc    authservice.Service
	authConfig authservice.Config
	uploadDir  string
}

func New(svc *speakinglessonservice.Service, authSvc authservice.Service, authConfig authservice.Config, uploadDir string) Handler {
	return Handler{
		svc:        svc,
		authSvc:    authSvc,
		authConfig: authConfig,
		uploadDir:  uploadDir,
	}
}

func (h *Handler) GetLesson(c echo.Context) error {
	userClaims, err := claims.GetClaims(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
	}
	sceneID := c.Param("id")
	res, err := h.svc.GetOrGenerateLesson(c.Request().Context(), userClaims.UserID, sceneID)
	if err != nil {
		slog.Error("speakinglesson: GetLesson failed", "scene_id", sceneID, "user_id", userClaims.UserID, "err", err)
		return errorhandling.ErrorHandling(err, c)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) PracticeTurn(c echo.Context) error {
	userClaims, err := claims.GetClaims(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
	}
	sceneID := c.Param("id")

	var localPath string
	var textInput string
	promptIndex := 0

	contentType := c.Request().Header.Get("Content-Type")
	if strings.Contains(contentType, "multipart/form-data") {
		if idxStr := c.FormValue("prompt_index"); idxStr != "" {
			if n, convErr := strconv.Atoi(idxStr); convErr == nil {
				promptIndex = n
			}
		}
		textInput = c.FormValue("text")
		if fileHeader, ferr := c.FormFile("audio"); ferr == nil && fileHeader != nil {
			p, uerr := upload.SaveRecording(fileHeader, h.uploadDir)
			if uerr != nil {
				return errorhandling.ErrorHandling(uerr, c)
			}
			localPath = p
		}
	} else {
		var body struct {
			Text        string `json:"text"`
			PromptIndex int    `json:"prompt_index"`
		}
		if bindErr := c.Bind(&body); bindErr != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid_request"})
		}
		textInput = body.Text
		promptIndex = body.PromptIndex
	}

	res, err := h.svc.PracticeTurn(c.Request().Context(), userClaims.UserID, sceneID, localPath, textInput, promptIndex)
	if err != nil {
		slog.Error("speakinglesson: PracticeTurn failed", "scene_id", sceneID, "user_id", userClaims.UserID, "err", err)
		return errorhandling.ErrorHandling(err, c)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) UpdateProgress(c echo.Context) error {
	userClaims, err := claims.GetClaims(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
	}
	sceneID := c.Param("id")

	var req struct {
		Phase             string   `json:"phase"`
		CompletedPatterns []string `json:"completed_patterns"`
		PracticeIndex     *int     `json:"practice_index"`
	}
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid_request"})
	}

	res, err := h.svc.UpdateProgress(
		c.Request().Context(),
		userClaims.UserID,
		sceneID,
		speakinglesson.LessonPhase(req.Phase),
		req.CompletedPatterns,
		req.PracticeIndex,
	)
	if err != nil {
		return errorhandling.ErrorHandling(err, c)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) AdminRegenerate(c echo.Context) error {
	sceneID := c.Param("id")
	res, err := h.svc.RegenerateLesson(c.Request().Context(), sceneID)
	if err != nil {
		return errorhandling.ErrorHandling(err, c)
	}
	return c.JSON(http.StatusOK, res)
}
