package aiaccessservice

import (
	"context"

	"shadowing-backend/internal/pkg/richerror"
	postgresaiaccess "shadowing-backend/internal/repository/postgres/aiaccess"
)

// UsageStatus - جوابِ endpoint کاربرمحور «مصرف امروز من».
type UsageStatus struct {
	HasActiveSubscription        bool    `json:"has_active_subscription"`
	UsedTokens                   int     `json:"used_tokens"`
	DailyLimit                   int     `json:"daily_limit"`
	RemainingTokens              int     `json:"remaining_tokens"`
	CreditBalance                int     `json:"credit_balance"`
	EstimatedCostUSD             float64 `json:"estimated_cost_usd"`
	FreeTrialAvailable           bool    `json:"free_trial_available"`
	ApproxRemainingConversations int     `json:"approx_remaining_conversations"`
}

// Status مصرف امروز کاربر و وضعیت سهمیه‌ی رایگان/اشتراک را برمی‌گرداند.
func (s *Service) Status(ctx context.Context, userID string) (UsageStatus, error) {
	const op = "aiaccess.Status"

	active, err := s.subs.HasActiveSubscription(ctx, userID)
	if err != nil {
		return UsageStatus{}, richerror.New(op).WithErr(err).WithMessage("خطا در بررسی اشتراک")
	}

	input, output, err := s.usage.GetUsage(ctx, userID, today())
	if err != nil {
		return UsageStatus{}, richerror.New(op).WithErr(err).WithMessage("خطا در خواندن مصرف امروز")
	}

	used := input + output
	limit := s.dailyLimit()
	remaining := limit - used
	if remaining < 0 {
		remaining = 0
	}

	credit, err := s.usage.GetCredit(ctx, userID)
	if err != nil {
		return UsageStatus{}, richerror.New(op).WithErr(err).WithMessage("خطا در خواندن اعتبار توکن")
	}

	lifetime, err := s.usage.GetLifetimeTotal(ctx, userID)
	if err != nil {
		lifetime = 0
	}

	freeTrialAvailable := !active && lifetime == 0
	approxConvs := 0
	if active {
		avail := remaining + credit
		if avail > 0 {
			approxConvs = avail / freeTrialTokenBudget
			if approxConvs < 1 {
				approxConvs = 1
			}
		}
	} else if freeTrialAvailable {
		approxConvs = 1
	}

	return UsageStatus{
		HasActiveSubscription:        active,
		UsedTokens:                   used,
		DailyLimit:                   limit,
		RemainingTokens:              remaining,
		CreditBalance:                credit,
		EstimatedCostUSD:             s.costUSD(input, output),
		FreeTrialAvailable:           freeTrialAvailable,
		ApproxRemainingConversations: approxConvs,
	}, nil
}

// UsageReport - جوابِ endpoint ادمین «هزینه‌ی واقعی AI».
type UsageReport struct {
	TotalCostUSD  float64                       `json:"total_cost_usd"`
	PeriodCostUSD float64                       `json:"period_cost_usd"`
	PeriodDays    int                           `json:"period_days"`
	Daily         []postgresaiaccess.DailyUsage `json:"daily"`
	DailyCostUSD  []float64                     `json:"daily_cost_usd"`
}

func (s *Service) Report(ctx context.Context, days int) (UsageReport, error) {
	const op = "aiaccess.Report"

	stats, err := s.usage.Stats(ctx, days)
	if err != nil {
		return UsageReport{}, richerror.New(op).WithErr(err)
	}

	if stats.Daily == nil {
		stats.Daily = []postgresaiaccess.DailyUsage{}
	}

	report := UsageReport{
		TotalCostUSD:  s.costUSD(stats.TotalInputTokens, stats.TotalOutputTokens),
		PeriodCostUSD: s.costUSD(stats.PeriodInputTokens, stats.PeriodOutputTokens),
		PeriodDays:    days,
		Daily:         stats.Daily,
		DailyCostUSD:  make([]float64, len(stats.Daily)),
	}
	for i, d := range stats.Daily {
		report.DailyCostUSD[i] = s.costUSD(d.InputTokens, d.OutputTokens)
	}
	return report, nil
}

