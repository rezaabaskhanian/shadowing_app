package userservice

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	domain "shadowing-backend/internal/domain/user"
	"shadowing-backend/internal/pkg/errmesg"
	"shadowing-backend/internal/pkg/richerror"
	otpservice "shadowing-backend/internal/service/otp"
	"shadowing-backend/internal/service/user/dto"
	"strings"

	"github.com/jackc/pgx/v5"
)

// GuestLogin با شناسه‌ی دستگاه یک حساب مهمان سبک برمی‌گرداند (یا می‌سازد) تا کاربر
// بدون اجبار به ثبت‌نام همان ابتدا اپ و صحنه اول را تجربه کند.
func (s Service) GuestLogin(deviceID string) (dto.LoginResponse, error) {
	const op = "userservice.GuestLogin"

	trimmed := strings.TrimSpace(deviceID)
	if len(trimmed) < 6 {
		return dto.LoginResponse{}, errors.New("شناسه دستگاه نامعتبر است")
	}

	sum := sha256.Sum256([]byte("lingoflow_guest:" + trimmed))
	guestPhone := "guest_" + hex.EncodeToString(sum[:])[:16]

	user, err := s.repo.GetUserByPhoneNumber(guestPhone)
	if err != nil {
		if !errors.Is(err, pgx.ErrNoRows) {
			return dto.LoginResponse{}, richerror.New(op).WithErr(err).WithMessage("خطا در بازیابی کاربر مهمان")
		}
		newGuest, domErr := domain.NewGuestUser(guestPhone)
		if domErr != nil {
			return dto.LoginResponse{}, richerror.New(op).WithErr(domErr)
		}
		user, err = s.repo.CreateUser(newGuest)
		if err != nil {
			// در صورت تداخل همزمان، دوباره می‌خوانیم
			user, err = s.repo.GetUserByPhoneNumber(guestPhone)
			if err != nil {
				return dto.LoginResponse{}, richerror.New(op).WithErr(err).WithMessage("خطا در ساخت کاربر مهمان")
			}
		}
	}

	accessToken, err := s.auth.CreateAccessToken(user)
	if err != nil {
		return dto.LoginResponse{}, richerror.New(op).WithErr(err).WithMessage("خطا در تولید توکن")
	}
	refreshToken, err := s.auth.CreateRefreshToken(user)
	if err != nil {
		return dto.LoginResponse{}, richerror.New(op).WithErr(err).WithMessage("خطا در تولید توکن")
	}

	return dto.LoginResponse{
		UserInfo: dto.UserInfo{
			ID:       string(user.ID),
			Nickname: user.NickName,
			Phone:    user.Phone,
			Role:     user.Role,
		},
		Tokens: dto.Tokens{
			AccessToken:  accessToken,
			RefreshToken: refreshToken,
		},
	}, nil
}

// UpgradeGuest حساب مهمان فعلی را با حفظ پیشرفت‌ها به حساب کاربری دائمی تبدیل می‌کند.
func (s Service) UpgradeGuest(ctx context.Context, userID string, req dto.RegisterRequest) (dto.RegisterResponse, error) {
	const op = "user.UpgradeGuest"

	if s.otp != nil {
		if err := s.otp.ConsumeToken(ctx, req.Phone, otpservice.PurposeRegister, req.OtpToken); err != nil {
			return dto.RegisterResponse{}, err
		}
	}

	_, err := s.repo.GetUserByPhoneNumber(req.Phone)
	if err == nil {
		return dto.RegisterResponse{}, errors.New(errmesg.ErrorMsgPhoneNumberIsNotUniqe)
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return dto.RegisterResponse{}, fmt.Errorf("database error: %w", err)
	}

	validated, err := domain.NewUser(req.Nickname, req.Password, req.Phone, "user")
	if err != nil {
		return dto.RegisterResponse{}, fmt.Errorf("%s: %w", op, err)
	}

	updatedUser, err := s.repo.UpgradeGuest(ctx, userID, validated.NickName, validated.Phone, validated.Password)
	if err != nil {
		return dto.RegisterResponse{}, richerror.New(op).WithErr(err).WithMessage("ارتقای حساب مهمان ناموفق بود")
	}

	accessToken, err := s.auth.CreateAccessToken(updatedUser)
	if err != nil {
		return dto.RegisterResponse{}, fmt.Errorf("token generation failed")
	}
	refreshToken, err := s.auth.CreateRefreshToken(updatedUser)
	if err != nil {
		return dto.RegisterResponse{}, fmt.Errorf("token generation failed")
	}

	return dto.RegisterResponse{
		UserInfo: dto.UserInfo{
			ID:       string(updatedUser.ID),
			Nickname: updatedUser.NickName,
			Phone:    updatedUser.Phone,
			Role:     updatedUser.Role,
		},
		Tokens: dto.Tokens{
			AccessToken:  accessToken,
			RefreshToken: refreshToken,
		},
	}, nil
}

