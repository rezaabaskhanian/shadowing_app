// Package aiaccessservice کنترل دسترسی و سقف مصرف فیچرهای AI-heavy
// (AI Conversation، Free Speech و...) را متمرکز می‌کند:
//   - کاربر رایگان: فقط ۱ مکالمه‌ی آزمایشی کوتاه (تا freeTrialTokenBudget).
//   - کاربر دارای اشتراک: سقف محافظتی روزانه (پیش‌فرض ۲۵,۰۰۰ توکن، قابل تغییر
//     از پنل ادمین) + امکان استفاده از اعتبار تاپ‌آپ پس از پر شدن سقف روزانه.
package aiaccessservice

import (
	"context"
	"log/slog"
	"strconv"
	"strings"
	"time"

	"shadowing-backend/internal/pkg/richerror"
	postgresaiaccess "shadowing-backend/internal/repository/postgres/aiaccess"
	settingsservice "shadowing-backend/internal/service/settings"
)

const (
	// سقف روزانه‌ی محافظتی برای کاربر مشترک (~۳ تا ۴ مکالمه کوتاه ۵ نوبتی در روز).
	defaultDailyTokenLimit = 25_000
	// بودجه‌ی کل عمر برای ۱ مکالمه‌ی آزمایشی رایگان (کاربر بدون اشتراک).
	freeTrialTokenBudget = 6_000
	// تخمین محافظه‌کارانه برای فراخوانی‌هایی که توکن واقعی برنمی‌گردانند.
	EstimatedFlatCallInputTokens  = 300
	EstimatedFlatCallOutputTokens = 100
)

type SubscriptionChecker interface {
	HasActiveSubscription(ctx context.Context, userID string) (bool, error)
}

type UsageRepository interface {
	AddAndGetTotal(ctx context.Context, userID string, day time.Time, inputTokens, outputTokens int) (int, error)
	GetUsage(ctx context.Context, userID string, day time.Time) (inputTokens, outputTokens int, err error)
	GetLifetimeTotal(ctx context.Context, userID string) (int, error)
	Stats(ctx context.Context, days int) (postgresaiaccess.UsageStats, error)
	GetCredit(ctx context.Context, userID string) (int, error)
	AddCredit(ctx context.Context, userID string, tokens int) (int, error)
	DecrementCredit(ctx context.Context, userID string, tokens int) error
}

type Service struct {
	subs     SubscriptionChecker
	usage    UsageRepository
	settings *settingsservice.Service
}

func New(subs SubscriptionChecker, usage UsageRepository, settings *settingsservice.Service) *Service {
	return &Service{subs: subs, usage: usage, settings: settings}
}

func (s *Service) dailyLimit() int {
	if v := strings.TrimSpace(s.settings.Get(settingsservice.KeyAIDailyTokenLimit)); v != "" {
		if n, err := strconv.Atoi(v); err == nil && n > 0 {
			return n
		}
	}
	return defaultDailyTokenLimit
}

func today() time.Time {
	return time.Now().UTC().Truncate(24 * time.Hour)
}

// CheckAllowed بررسی می‌کند کاربر اجازه‌ی یک فراخوانی جدید AI را دارد یا نه.
func (s *Service) CheckAllowed(ctx context.Context, op richerror.Op, userID string) error {
	active, err := s.subs.HasActiveSubscription(ctx, userID)
	if err != nil {
		return richerror.New(op).WithErr(err).WithMessage("خطا در بررسی اشتراک")
	}
	if !active {
		lifetime, err := s.usage.GetLifetimeTotal(ctx, userID)
		if err != nil {
			return richerror.New(op).WithErr(err).WithMessage("خطا در بررسی سهمیه رایگان")
		}
		if lifetime < freeTrialTokenBudget {
			return nil
		}
		return richerror.New(op).WithKind(richerror.KindForbidden).
			WithMessage("سهمیه ۱ مکالمه رایگان با هوش مصنوعی تمام شده؛ برای ادامه اشتراک ویژه تهیه کن")
	}

	input, output, err := s.usage.GetUsage(ctx, userID, today())
	if err != nil {
		return richerror.New(op).WithErr(err).WithMessage("خطا در بررسی سقف مصرف روزانه")
	}
	if input+output < s.dailyLimit() {
		return nil
	}

	credit, err := s.usage.GetCredit(ctx, userID)
	if err != nil {
		return richerror.New(op).WithErr(err).WithMessage("خطا در بررسی اعتبار توکن")
	}
	if credit <= 0 {
		return richerror.New(op).WithKind(richerror.KindForbidden).
			WithMessage("سقف مصرف امروزِ هوش مصنوعی تمام شده؛ فردا دوباره در دسترس است یا از داخل اپ توکن اضافه بخر")
	}
	return nil
}

// CheckStartConversationAllowed اجازه‌ی شروع یک مکالمه‌ی جدید AI را می‌دهد:
// کاربر رایگان فقط زمانی اجازه دارد که هنوز هیچ توکنی مصرف نکرده باشد (دقیقاً ۱ بار).
func (s *Service) CheckStartConversationAllowed(ctx context.Context, op richerror.Op, userID string) error {
	active, err := s.subs.HasActiveSubscription(ctx, userID)
	if err != nil {
		return richerror.New(op).WithErr(err).WithMessage("خطا در بررسی اشتراک")
	}
	if !active {
		lifetime, err := s.usage.GetLifetimeTotal(ctx, userID)
		if err != nil {
			return richerror.New(op).WithErr(err).WithMessage("خطا در بررسی سهمیه رایگان")
		}
		if lifetime > 0 {
			return richerror.New(op).WithKind(richerror.KindForbidden).
				WithMessage("سهمیه ۱ مکالمه رایگان با هوش مصنوعی را استفاده کرده‌ای؛ برای مکالمه‌های بیشتر اشتراک ویژه تهیه کن")
		}
		return nil
	}
	return s.CheckAllowed(ctx, op, userID)
}

// RecordUsage مصرف توکن را ثبت می‌کند؛ فقط برای مشترک‌هایی که از سقف روزانه
// گذشته‌اند از اعتبار تاپ‌آپ کم می‌شود (کاربر رایگان صرفاً در ai_daily_usage ثبت می‌شود).
func (s *Service) RecordUsage(ctx context.Context, userID string, inputTokens, outputTokens int) {
	total := inputTokens + outputTokens
	if total <= 0 {
		return
	}

	active, subErr := s.subs.HasActiveSubscription(ctx, userID)
	beforeInput, beforeOutput, err := s.usage.GetUsage(ctx, userID, today())
	if err != nil {
		slog.Warn("aiaccess: failed to read usage before recording", "user_id", userID, "err", err)
	}
	wasOverDailyLimit := subErr == nil && active && err == nil && beforeInput+beforeOutput >= s.dailyLimit()

	if _, err := s.usage.AddAndGetTotal(ctx, userID, today(), inputTokens, outputTokens); err != nil {
		slog.Warn("aiaccess: failed to record usage", "user_id", userID, "err", err)
		return
	}

	if wasOverDailyLimit {
		if err := s.usage.DecrementCredit(ctx, userID, total); err != nil {
			slog.Warn("aiaccess: failed to decrement token credit", "user_id", userID, "err", err)
		}
	}
}

func (s *Service) AddCredit(ctx context.Context, userID string, tokens int) error {
	if tokens <= 0 {
		return nil
	}
	_, err := s.usage.AddCredit(ctx, userID, tokens)
	return err
}
