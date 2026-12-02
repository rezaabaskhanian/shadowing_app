package aiconversationservice

import (
	"context"
	"log/slog"
	"os"
	"strings"
	"time"

	"shadowing-backend/internal/domain/aiconversation"
	"shadowing-backend/internal/pkg/richerror"
	aiservice "shadowing-backend/internal/service/ai"
	aiaccessservice "shadowing-backend/internal/service/aiaccess"
	"shadowing-backend/internal/service/aiconversation/dto"

	"github.com/google/uuid"
)

// SendTurn یک نوبتِ صوتیِ کاربر را رونویسی، در تاریخچه ثبت و پاسخ AI را
// (متن + صدا) برمی‌گرداند. صدای کاربر هیچ‌وقت روی سرور نگه داشته نمی‌شود.
func (s *Service) SendTurn(ctx context.Context, userIDStr, conversationIDStr, localAudioPath string) (*dto.SendTurnResponse, error) {
	const op = "aiconversation.SendTurn"

	defer func() {
		if err := os.Remove(localAudioPath); err != nil && !os.IsNotExist(err) {
			slog.Warn("aiconversation: failed to remove temp recording", "err", err)
		}
	}()

	userID, err := uuid.Parse(userIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithMessage("invalid user ID").WithKind(richerror.KindInvalid)
	}
	conversationID, err := uuid.Parse(conversationIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithMessage("invalid conversation ID").WithKind(richerror.KindInvalid)
	}

	conv, err := s.conversations.GetByID(ctx, conversationID)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	if conv.UserID != userID {
		return nil, richerror.New(op).WithMessage("not your conversation").WithKind(richerror.KindForbidden)
	}
	if conv.Status == aiconversation.StatusCompleted {
		return nil, richerror.New(op).WithMessage("conversation already ended").WithKind(richerror.KindInvalid)
	}

	if err := s.access.CheckAllowed(ctx, op, userIDStr); err != nil {
		return nil, err
	}

	turnStart := time.Now()
	transcript, err := s.transcriber.TranscribeOnly(ctx, localAudioPath)
	transcribeDur := time.Since(turnStart)
	if err != nil || strings.TrimSpace(transcript) == "" {
		return nil, richerror.New(op).WithErr(err).
			WithMessage("didn't catch that, please try again").WithKind(richerror.KindInvalid)
	}

	return s.processUserTurn(ctx, op, userIDStr, conv, transcript, turnStart, transcribeDur)
}

// SendTextTurn یک جمله‌ی متنی که کاربر مستقیماً در صحنه اضافه کرده را ثبت و پاسخ AI را برمی‌گرداند.
func (s *Service) SendTextTurn(ctx context.Context, userIDStr, conversationIDStr, text string) (*dto.SendTurnResponse, error) {
	const op = "aiconversation.SendTextTurn"

	cleanText := strings.TrimSpace(text)
	if cleanText == "" {
		return nil, richerror.New(op).WithMessage("متن جمله نمی‌تواند خالی باشد").WithKind(richerror.KindInvalid)
	}

	userID, err := uuid.Parse(userIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithMessage("invalid user ID").WithKind(richerror.KindInvalid)
	}
	conversationID, err := uuid.Parse(conversationIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithMessage("invalid conversation ID").WithKind(richerror.KindInvalid)
	}

	conv, err := s.conversations.GetByID(ctx, conversationID)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	if conv.UserID != userID {
		return nil, richerror.New(op).WithMessage("not your conversation").WithKind(richerror.KindForbidden)
	}
	if conv.Status == aiconversation.StatusCompleted {
		return nil, richerror.New(op).WithMessage("conversation already ended").WithKind(richerror.KindInvalid)
	}

	if err := s.access.CheckAllowed(ctx, op, userIDStr); err != nil {
		return nil, err
	}

	return s.processUserTurn(ctx, op, userIDStr, conv, cleanText, time.Now(), 0)
}

func (s *Service) processUserTurn(
	ctx context.Context,
	op richerror.Op,
	userIDStr string,
	conv *aiconversation.Conversation,
	transcript string,
	turnStart time.Time,
	transcribeDur time.Duration,
) (*dto.SendTurnResponse, error) {

	history, err := s.turns.ListByConversation(ctx, conv.ID)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}

	var grammarCorrection, grammarExplanation string
	grammarStart := time.Now()
	grammar, grammarErr := s.ai.CheckGrammar(ctx, transcript)
	grammarDur := time.Since(grammarStart)
	if grammarErr == nil {
		grammarCorrection, grammarExplanation = grammar.Corrected, grammar.Explanation
		// CheckGrammar توکنِ واقعی برنمی‌گرداند؛ یک تخمینِ ثابتِ محافظه‌کارانه
		// به مصرفِ روزانه اضافه می‌شود (نگاه کنید به aiaccessservice.EstimatedFlatCallTokens).
		s.access.RecordUsage(ctx, userIDStr, aiaccessservice.EstimatedFlatCallInputTokens, aiaccessservice.EstimatedFlatCallOutputTokens)
	} else {
		slog.Warn("aiconversation: grammar check failed", "err", grammarErr)
	}

	userTurn, err := aiconversation.NewTurn(conv.ID, aiconversation.RoleUser, transcript, "", len(history))
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	userTurn.GrammarCorrection = grammarCorrection
	userTurn.GrammarExplanation = grammarExplanation
	if err := s.turns.Insert(ctx, userTurn); err != nil {
		return nil, richerror.New(op).WithErr(err)
	}

	tp, err := s.conversationTopic(ctx, conv)
	if err != nil {
		return nil, err
	}

	turnNumber := conv.TurnCount + 1

	assistantText, assistantTextFA, shouldEnd := fallbackReply(turnNumber)
	var usage aiservice.TokenUsage
	converseStart := time.Now()
	if s.ai.Enabled() {
		aiHistory := make([]aiservice.ConversationTurn, 0, len(history)+1)
		for _, t := range history {
			aiHistory = append(aiHistory, aiservice.ConversationTurn{Role: string(t.Role), Text: t.Text})
		}
		aiHistory = append(aiHistory, aiservice.ConversationTurn{Role: string(aiconversation.RoleUser), Text: transcript})

		topicDesc := tp.Description
		if len(history) >= 2 && history[0].Role == aiconversation.RoleAssistant && history[1].Role == aiconversation.RoleAssistant {
			topicDesc += "\n\n[LIVE SCENE JUMP-IN RULE]: The user jumped into this lesson scene mid-dialogue. Connect your reply directly to the scene's situation and lesson flow. HOWEVER, if the user's latest sentence is off-topic or unrelated to this scene, kindly let them know in 1 short sentence and suggest 1 natural sentence they could say instead (e.g., \"That's a bit off-topic for this scene — you could say: '...'\"), and explain the suggestion briefly in reply_fa."
		}

		if result, aiErr := s.ai.Converse(ctx, tp.Title, topicDesc, tp.Category, aiHistory, turnNumber,
			aiconversation.MaxUserTurns, aiconversation.WrapUpFromTurn); aiErr == nil && strings.TrimSpace(result.Reply) != "" {
			assistantText, assistantTextFA, shouldEnd, usage = result.Reply, strings.TrimSpace(result.ReplyFA), result.ShouldEnd, result.Usage
			s.access.RecordUsage(ctx, userIDStr, usage.InputTokens, usage.OutputTokens)
		} else {
			slog.Warn("aiconversation: converse failed or empty, using fallback reply", "err", aiErr)
		}
	}

	// سقفِ نوبت‌ها همیشه سمتِ سرور اعمال می‌شود، صرف‌نظر از اینکه مدل چه
	// چیزی برگردانده — تا هزینه/طولِ گفتگو هیچ‌وقت دستِ مدل نباشد. قبلاً اینجا
	// `shouldEnd || ...` بود که یعنی مدل می‌توانست هر نوبتی (حتی نوبتِ ۲) را
	// پایانِ گفتگو اعلام کند؛ الان shouldEnd فقط از WrapUpFromTurn به بعد
	// معتبر شمرده می‌شود، مطابقِ همان قاعده‌ای که در پرامپت هم گفته شده.
	isEnded := (shouldEnd && turnNumber >= aiconversation.WrapUpFromTurn) || turnNumber >= aiconversation.MaxUserTurns

	converseDur := time.Since(converseStart)

	synthStart := time.Now()
	audioURL := s.synthesize(ctx, assistantText)
	synthDur := time.Since(synthStart)

	assistantTurn, err := aiconversation.NewTurn(conv.ID, aiconversation.RoleAssistant, assistantText, audioURL, len(history)+1)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	assistantTurn.InputTokens = usage.InputTokens
	assistantTurn.OutputTokens = usage.OutputTokens
	if err := s.turns.Insert(ctx, assistantTurn); err != nil {
		return nil, richerror.New(op).WithErr(err)
	}

	status := aiconversation.StatusActive
	if isEnded {
		status = aiconversation.StatusCompleted
	}
	if err := s.conversations.UpdateProgress(ctx, conv.ID, turnNumber, status, usage.InputTokens, usage.OutputTokens); err != nil {
		return nil, richerror.New(op).WithErr(err)
	}

	// لاگِ زمان‌بندیِ هر مرحله‌ی یک نوبت، تا کندی حدسی نباشد.
	slog.Info("aiconversation: turn timing",
		"transcribe_ms", transcribeDur.Milliseconds(),
		"grammar_ms", grammarDur.Milliseconds(),
		"converse_ms", converseDur.Milliseconds(),
		"tts_ms", synthDur.Milliseconds(),
		"total_ms", time.Since(turnStart).Milliseconds(),
	)

	return &dto.SendTurnResponse{
		UserTranscript:         transcript,
		AssistantText:          assistantText,
		AssistantTextFA:        assistantTextFA,
		AssistantAudioURL:      audioURL,
		UserGrammarCorrection:  grammarCorrection,
		UserGrammarExplanation: grammarExplanation,
		TurnNumber:             turnNumber,
		MaxUserTurns:           aiconversation.MaxUserTurns,
		IsEnded:                isEnded,
	}, nil
}
