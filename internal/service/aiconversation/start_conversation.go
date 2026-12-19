package aiconversationservice

import (
	"context"
	"log/slog"
	"strings"

	"shadowing-backend/internal/domain/aiconversation"
	scene "shadowing-backend/internal/domain/learning/scene"
	"shadowing-backend/internal/pkg/richerror"
	aiservice "shadowing-backend/internal/service/ai"
	"shadowing-backend/internal/service/aiconversation/dto"

	"github.com/google/uuid"
)

// StartConversation یک گفتگوی تازه روی یک صحنه یا یک سناریوی نقش‌آفرینی
// (دقیقاً یکی از sceneIDStr/roleplayIDStr) می‌سازد و اولین نوبت (از طرف AI) را
// برمی‌گرداند. اگر AI یا TTS در دسترس نباشند، هیچ‌کدام درخواست را نمی‌شکنند —
// یک جمله‌ی افتتاحیه‌ی ثابت و/یا بدون صدا برمی‌گردد.
func (s *Service) StartConversation(ctx context.Context, userIDStr, sceneIDStr, roleplayIDStr string, seedLines []dto.SeedTurnDTO) (*dto.StartConversationResponse, error) {
	const op = "aiconversation.StartConversation"

	userID, err := uuid.Parse(userIDStr)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithMessage("invalid user ID").WithKind(richerror.KindInvalid)
	}

	var sceneUUID, roleplayUUID uuid.UUID
	var sceneDifficulty scene.DifficultyLevel
	var tp topic
	if roleplayIDStr != "" {
		if roleplayUUID, err = uuid.Parse(roleplayIDStr); err != nil {
			return nil, richerror.New(op).WithErr(err).WithMessage("invalid roleplay ID").WithKind(richerror.KindInvalid)
		}
		rp, err := s.roleplays.Get(ctx, roleplayIDStr)
		if err != nil {
			return nil, err
		}
		if !rp.IsActive {
			return nil, richerror.New(op).WithMessage("roleplay not found").WithKind(richerror.KindNotFound)
		}
		tp = roleplayTopic(rp)
	} else {
		if sceneUUID, err = uuid.Parse(sceneIDStr); err != nil {
			return nil, richerror.New(op).WithErr(err).WithMessage("invalid scene ID").WithKind(richerror.KindInvalid)
		}
		sc, err := s.scenes.GetByID(ctx, sceneIDStr)
		if err != nil {
			return nil, richerror.New(op).WithErr(err).WithMessage("scene not found").WithKind(richerror.KindNotFound)
		}
		sceneDifficulty = sc.Difficulty
		tp = topic{Title: sc.Title, Description: sc.Description, Category: sc.Category}
	}

	if err := s.access.CheckStartConversationAllowed(ctx, op, userIDStr); err != nil {
		return nil, err
	}

	seedHistory := make([]aiservice.ConversationTurn, 0, len(seedLines))
	for _, sl := range seedLines {
		text := strings.TrimSpace(sl.Text)
		if text == "" {
			continue
		}
		if speaker := strings.TrimSpace(sl.Speaker); speaker != "" {
			text = speaker + ": " + text
		}
		seedHistory = append(seedHistory, aiservice.ConversationTurn{
			Role: string(aiconversation.RoleAssistant),
			Text: text,
		})
	}
	if len(seedHistory) > 10 {
		seedHistory = seedHistory[len(seedHistory)-10:]
	}
	topicDesc := tp.Description
	isCombinedChallenge := false
	for _, sh := range seedHistory {
		if strings.Contains(sh.Text, "[COMBINED 3-LESSON CHALLENGE]") {
			isCombinedChallenge = true
			break
		}
	}
	if isCombinedChallenge {
		directive, missionSeed := buildCombinedChallengeDirective(sceneDifficulty)
		topicDesc += "\n\n" + directive
		if missionSeed != "" {
			seedHistory = append(seedHistory, aiservice.ConversationTurn{
				Role: string(aiconversation.RoleAssistant),
				Text: missionSeed,
			})
			if len(seedHistory) > 10 {
				seedHistory = seedHistory[len(seedHistory)-10:]
			}
		}
	} else if len(seedHistory) > 0 {
		topicDesc += "\n\n[LIVE SCENE JUMP-IN]: The user was practicing this lesson scene and just jumped in right after the dialogue lines above. Keep the conversation tightly connected to the lesson's storyline and vocabulary. Invite the user to continue the scene naturally from this exact moment."
	}

	openingText, openingTextFA := defaultOpeningText, defaultOpeningTextFA
	var usage aiservice.TokenUsage
	if s.ai.Enabled() {
		if result, aiErr := s.ai.Converse(ctx, tp.Title, topicDesc, tp.Category, seedHistory, 0,
			aiconversation.MaxUserTurns, aiconversation.WrapUpFromTurn); aiErr == nil && strings.TrimSpace(result.Reply) != "" {
			openingText, openingTextFA, usage = result.Reply, strings.TrimSpace(result.ReplyFA), result.Usage
		} else {
			slog.Warn("aiconversation: opening converse call failed, using fallback", "err", aiErr)
		}
	}

	s.access.RecordUsage(ctx, userIDStr, usage.InputTokens, usage.OutputTokens)

	audioURL := s.synthesize(ctx, openingText)

	conv, err := aiconversation.NewConversation(userID, sceneUUID, roleplayUUID)
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	conv.TotalInputTokens = usage.InputTokens
	conv.TotalOutputTokens = usage.OutputTokens
	if err := s.conversations.Create(ctx, conv); err != nil {
		return nil, richerror.New(op).WithErr(err)
	}

	for idx, seedTurn := range seedHistory {
		st, err := aiconversation.NewTurn(conv.ID, aiconversation.RoleAssistant, seedTurn.Text, "", idx)
		if err != nil {
			return nil, richerror.New(op).WithErr(err)
		}
		if err := s.turns.Insert(ctx, st); err != nil {
			return nil, richerror.New(op).WithErr(err)
		}
	}

	openingTurn, err := aiconversation.NewTurn(conv.ID, aiconversation.RoleAssistant, openingText, audioURL, len(seedHistory))
	if err != nil {
		return nil, richerror.New(op).WithErr(err)
	}
	openingTurn.InputTokens = usage.InputTokens
	openingTurn.OutputTokens = usage.OutputTokens
	if err := s.turns.Insert(ctx, openingTurn); err != nil {
		return nil, richerror.New(op).WithErr(err)
	}

	return &dto.StartConversationResponse{
		ConversationID: conv.ID.String(),
		SceneTitle:     tp.Title,
		OpeningTurn: dto.TurnDTO{
			Role:     string(aiconversation.RoleAssistant),
			Text:     openingText,
			TextFA:   openingTextFA,
			AudioURL: audioURL,
		},
		MaxUserTurns: aiconversation.MaxUserTurns,
		MaxHints:     aiconversation.MaxHints,
	}, nil
}
