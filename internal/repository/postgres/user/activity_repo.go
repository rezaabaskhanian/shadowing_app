package postgresuser

import (
	"context"
	"shadowing-backend/internal/pkg/richerror"
)

// UserActivityRow خلاصه‌ی فعالیت و وضعیت تعیین سطح یک کاربر برای صفحه‌ی «کاربران»
// پنل ادمین — همه‌چیز با یک کوئری JOIN خوانده می‌شود تا به داده‌ی کاربران
// تغییری وارد نشود.
type UserActivityRow struct {
	ID                    string   `json:"id"`
	NickName              string   `json:"nickname"`
	Phone                 string   `json:"phone"`
	Role                  string   `json:"role"`
	Points                int      `json:"points"`
	CreatedAt             string   `json:"created_at"`
	CurrentStreak         int      `json:"current_streak"`
	CompletedScenes       int      `json:"completed_scenes"`
	LastActivityAt        *string  `json:"last_activity_at"`
	HasActiveSubscription bool     `json:"has_active_subscription"`
	HasTested             bool     `json:"has_tested"`
	PlacementLevel        string   `json:"placement_level"`
	ManualLevel           string   `json:"manual_level"`
	TestScore             *float64 `json:"test_score"`
	VocabSize             int      `json:"vocab_size"`
	ListeningLevel        string   `json:"listening_level"`
	SpeakingLevel         string   `json:"speaking_level"`
	AssessedAt            *string  `json:"assessed_at"`
}

// CountWithSearch تعداد کاربرهایی که با فیلتر جست‌وجو (نام/شماره) مطابقت
// دارند را برمی‌گرداند — برای صفحه‌بندی لیست کاربران ادمین.
func (d DB) CountWithSearch(ctx context.Context, search string) (int, error) {
	const op = "postgresuser.CountWithSearch"

	var count int
	err := d.conn.QueryRow(ctx, `
		SELECT COUNT(*) FROM users
		WHERE ($1 = '' OR nickname ILIKE '%' || $1 || '%' OR phone ILIKE '%' || $1 || '%')
	`, search).Scan(&count)
	if err != nil {
		return 0, richerror.New(op).WithErr(err).WithMessage("failed to count users")
	}
	return count, nil
}

// ListWithActivity کاربرها را همراه با استریک، تعداد صحنه‌ی تکمیل‌شده، آخرین
// فعالیت، وضعیت اشتراک فعال و نتیجه‌ی تعیین سطح برمی‌گرداند.
func (d DB) ListWithActivity(ctx context.Context, limit, offset int, search string) ([]UserActivityRow, error) {
	const op = "postgresuser.ListWithActivity"

	const query = `
		SELECT
			u.id::text, u.nickname, u.phone, u.role, u.points, u.created_at::text,
			COALESCE(s.current, 0) AS current_streak,
			COALESCE(sp.completed_count, 0) AS completed_scenes,
			sp.last_activity_at::text,
			COALESCE(sub.has_active, false) AS has_active_subscription,
			(prof.user_id IS NOT NULL) AS has_tested,
			COALESCE(prof.level, '') AS placement_level,
			COALESCE(ulo.difficulty, '') AS manual_level,
			prof.overall_score AS test_score,
			COALESCE(prof.vocab_size, 0) AS vocab_size,
			COALESCE(prof.listening_level, '') AS listening_level,
			COALESCE(prof.speaking_level, '') AS speaking_level,
			prof.assessed_at::text AS assessed_at
		FROM users u
		LEFT JOIN streaks s ON s.user_id = u.id
		LEFT JOIN (
			SELECT user_id,
				COUNT(*) FILTER (WHERE is_completed) AS completed_count,
				MAX(last_accessed_at) AS last_activity_at
			FROM scene_progress
			GROUP BY user_id
		) sp ON sp.user_id = u.id
		LEFT JOIN (
			SELECT user_id, true AS has_active
			FROM user_subscriptions
			WHERE status = 'active' AND expires_at > now()
			GROUP BY user_id
		) sub ON sub.user_id = u.id
		LEFT JOIN speaking_profiles prof ON prof.user_id = u.id
		LEFT JOIN user_level_overrides ulo ON ulo.user_id = u.id
		WHERE ($3 = '' OR u.nickname ILIKE '%' || $3 || '%' OR u.phone ILIKE '%' || $3 || '%')
		ORDER BY u.created_at DESC
		LIMIT $1 OFFSET $2
	`

	rows, err := d.conn.Query(ctx, query, limit, offset, search)
	if err != nil {
		return nil, richerror.New(op).WithErr(err).WithMessage("failed to query users activity")
	}
	defer rows.Close()

	var list []UserActivityRow
	for rows.Next() {
		var row UserActivityRow
		if err := rows.Scan(
			&row.ID, &row.NickName, &row.Phone, &row.Role, &row.Points, &row.CreatedAt,
			&row.CurrentStreak, &row.CompletedScenes, &row.LastActivityAt, &row.HasActiveSubscription,
			&row.HasTested, &row.PlacementLevel, &row.ManualLevel, &row.TestScore,
			&row.VocabSize, &row.ListeningLevel, &row.SpeakingLevel, &row.AssessedAt,
		); err != nil {
			return nil, richerror.New(op).WithErr(err).WithMessage("failed to scan user activity row")
		}
		list = append(list, row)
	}
	if err := rows.Err(); err != nil {
		return nil, richerror.New(op).WithErr(err)
	}

	return list, nil
}

