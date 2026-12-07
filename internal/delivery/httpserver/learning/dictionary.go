package learninghandler

import (
	"net/http"
	"strings"

	"github.com/labstack/echo/v4"
)

func (h Handler) lookupDictionary(c echo.Context) error {
	if h.dictionarySvc == nil {
		return c.JSON(http.StatusServiceUnavailable, map[string]string{
			"message": "dictionary service is not available",
		})
	}
	word := strings.TrimSpace(c.QueryParam("word"))
	if word == "" {
		return c.JSON(http.StatusBadRequest, map[string]string{
			"message": "word is required",
		})
	}
	contextSentence := strings.TrimSpace(c.QueryParam("context"))
	entry, err := h.dictionarySvc.Lookup(c.Request().Context(), word, contextSentence)
	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{
			"message": "failed to look up word",
		})
	}
	return c.JSON(http.StatusOK, entry)
}

