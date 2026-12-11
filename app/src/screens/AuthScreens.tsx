import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mic,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { GradientFill } from '../components/GradientFill';
import { GuestDemoScreen } from './GuestDemoScreen';

const appLogoMark = require('../assets/brand/app-logo-mark.png');
import { FONT_FAMILY } from '../theme/typography';
import { useLanguage } from '../data/i18n';
import { useAuth } from '../data/AuthContext';
import {
  resetPassword as resetPasswordApi,
  sendOtp as sendOtpApi,
  verifyOtp as verifyOtpApi,
} from '../api/auth';

type AuthMode = 'login' | 'register' | 'reset' | 'demo';

// خطای سطح شبکه (سرور در دسترس نیست) را از خطای منطقی سرور جدا می‌کند.
const isNetworkError = (e: any) =>
  e instanceof TypeError || /network request failed/i.test(e?.message || '');

export const AuthScreens = ({
  initialMode = 'login',
  onClose,
}: {
  initialMode?: AuthMode;
  onClose?: () => void;
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  const content =
    mode === 'demo' ? (
      <GuestDemoScreen
        onClose={() => (onClose ? onClose() : setMode('login'))}
        onStartRegister={() => setMode('register')}
      />
    ) : mode === 'register' ? (
      <RegisterScreen onBack={() => setMode('login')} />
    ) : mode === 'reset' ? (
      <ResetPasswordScreen onBack={() => setMode('login')} />
    ) : (
      <LoginScreen
        onRegister={() => setMode('register')}
        onReset={() => setMode('reset')}
        onTryDemo={() => setMode('demo')}
      />
    );

  if (!onClose) return content;

  return (
    <View style={{ flex: 1 }}>
      {content}
      <TouchableOpacity
        onPress={onClose}
        activeOpacity={0.8}
        style={{
          position: 'absolute',
          top: 48,
          right: 20,
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: 'rgba(0,0,0,0.06)',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 20,
        }}
      >
        <Text style={{ fontSize: 18, color: '#475569', fontWeight: '700' }}>✕</Text>
      </TouchableOpacity>
    </View>
  );
};

// PASSWORD LOGIN SCREEN
/**
 * اسکرولِ صفحه‌های ورود/ثبت‌نام. اپ edge-to-edge است و روی اندروید جدید
 * adjustResize دیگر صفحه را کوچک نمی‌کند؛ بدون KeyboardAvoidingView کیبورد روی
 * فیلدها و دکمه‌ها می‌نشست و صفحه اسکرول نمی‌شد.
 */
const AuthScroll = ({ children }: { children: React.ReactNode }) => (
  <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.authContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  </KeyboardAvoidingView>
);

const LoginScreen = ({
  onRegister,
  onReset,
  onTryDemo,
}: {
  onRegister: () => void;
  onReset: () => void;
  onTryDemo: () => void;
}) => {
  const { t, language } = useLanguage();
  // فارسی: آیکون فیلد سمت راست، متن راست‌چین، دکمه‌ی برگشت سمت راست.
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : null;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!phone.trim() || !password) {
      setError(t('fillAllFields'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(phone.trim(), password);
    } catch (e: any) {
      setError(isNetworkError(e) ? t('networkError') : e?.message || t('loginFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScroll>
      {/* Brand Header */}
      <View style={styles.brandHeader}>
        <View style={[styles.brandBadge, { overflow: 'hidden', backgroundColor: '#FFFFFF' }]}>
          <Image source={appLogoMark} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        </View>
        {/* اسم برند نارنجی، بقیه‌ی تیتر تیره. */}
        <Text style={styles.authTitle}>
          {t('welcomeBack').replace('LingoFlow', '')}
          <Text style={styles.brandWord}>LingoFlow</Text>
        </Text>
        <Text style={styles.authSub}>{t('loginSub')}</Text>
      </View>

      {/* Input Fields */}
      <Text style={[styles.fieldLabel, ta]}>{t('fieldPhoneLabel')}</Text>
      <View style={[styles.inputWrap, rr]}>
        <Phone color={COLORS.textSecondary} size={20} />
        <TextInput
          placeholder={t('phoneNumber')}
          placeholderTextColor={COLORS.textSecondary}
          style={[styles.input, ta]}
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          autoCapitalize="none"
        />
      </View>

      <Text style={[styles.fieldLabel, ta]}>{t('fieldPasswordLabel')}</Text>

      <View style={[styles.inputWrap, rr]}>
        <Lock color={COLORS.textSecondary} size={20} />
        <TextInput
          placeholder={t('password')}
          placeholderTextColor={COLORS.textSecondary}
          secureTextEntry={!showPassword}
          style={[styles.input, ta]}
          autoCapitalize="none"
          value={password}
          onChangeText={setPassword}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
          {showPassword ? (
            <EyeOff color={COLORS.textSecondary} size={19} />
          ) : (
            <Eye color={COLORS.textSecondary} size={19} />
          )}
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <TouchableOpacity style={[styles.forgotButton, rtl ? styles.selfEnd : styles.selfStart]} onPress={onReset} hitSlop={{ top: 12, bottom: 12, left: 16, right: 16 }}>
        <Text style={styles.linkText}>{t('forgotPassword')}</Text>
      </TouchableOpacity>

      {/* Password Login CTA */}
      <TouchableOpacity style={styles.primaryButton} onPress={handleLogin} disabled={loading}>
        <GradientFill from="#FF4D15" to="#FF7043" horizontal />
        {loading ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <View style={[styles.primaryInner, rr]}>
            <Text style={styles.primaryButtonText}>{t('login')}</Text>
            {rtl ? <ArrowLeft color={COLORS.white} size={18} /> : <ArrowRight color={COLORS.white} size={18} />}
          </View>
        )}
      </TouchableOpacity>

      {/* تست سریع بدون ثبت‌نام برای کاهش اصطکاک ورود اول */}
      <TouchableOpacity style={styles.demoBtn} onPress={onTryDemo} activeOpacity={0.85}>
        <Mic size={16} color={COLORS.primary} />
        <Text style={styles.demoBtnText}>
          {rtl ? 'اول بدون ثبت‌نام ۱ دقیقه امتحان کن' : 'Try 1-min Demo Without Signup'}
        </Text>
      </TouchableOpacity>

      {/* ثبت‌نام یک لینک متنی است تا «ورود» تنها دکمه‌ی پررنگ صفحه بماند. */}
      <View style={[styles.registerRow, rr]}>
        <Text style={styles.registerHint}>{t('noAccountYet')}</Text>
        <TouchableOpacity onPress={onRegister} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={[styles.linkText, styles.underline]}>{t('signUp')}</Text>
        </TouchableOpacity>
      </View>
    </AuthScroll>
  );
};

const OTP_LENGTH = 5;

// مرحله‌ی مشترک وارد کردن کد پیامکی؛ هم ثبت‌نام هم بازیابی رمز از این
// استفاده می‌کنند. onVerified توکن یک‌بارمصرف حاصل از otp/verify را
// برمی‌گرداند که مرحله‌ی بعد (register/reset-pass) به آن نیاز دارد.
const OtpStep = ({
  phone,
  purpose,
  onVerified,
  onBack,
}: {
  phone: string;
  purpose: 'register' | 'reset';
  onVerified: (token: string) => void;
  onBack: () => void;
}) => {
  const { t, language } = useLanguage();
  // فارسی: آیکون فیلد سمت راست، متن راست‌چین، دکمه‌ی برگشت سمت راست.
  const rtl = language === 'fa';
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<TextInput>(null);
  const autoSubmittedRef = useRef(false);

  const handleVerify = async (value?: string) => {
    const finalCode = (value ?? code).trim();
    if (finalCode.length < OTP_LENGTH) {
      setError(t('fillAllFields'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      const token = await verifyOtpApi(phone, finalCode, purpose);
      onVerified(token);
    } catch (e: any) {
      autoSubmittedRef.current = false;
      setError(isNetworkError(e) ? t('networkError') : e?.message || t('registerFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleChangeCode = (text: string) => {
    const digits = text.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH);
    setCode(digits);
    if (error) setError('');
  };

  // کدی که با پیامک خودکار خونده می‌شه (iOS: textContentType="oneTimeCode"،
  // اندروید: autoComplete="sms-otp") یا دستی کامل می‌شه، به‌محض رسیدن به
  // ۵ رقم خودکار تایید می‌شه؛ نیازی به فشردن دکمه نیست.
  useEffect(() => {
    if (code.length === OTP_LENGTH && !loading && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      handleVerify(code);
    }
    if (code.length < OTP_LENGTH) {
      autoSubmittedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const handleResend = async () => {
    setError('');
    setResending(true);
    try {
      await sendOtpApi(phone, purpose);
    } catch (e: any) {
      setError(isNetworkError(e) ? t('networkError') : e?.message || t('registerFailed'));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthScroll>
      <TouchableOpacity style={[styles.backButton, rtl && styles.selfEnd]} onPress={onBack}>
        {rtl ? <ArrowRight color={COLORS.text} size={20} /> : <ArrowLeft color={COLORS.text} size={20} />}
      </TouchableOpacity>

      <View style={styles.brandHeader}>
        <View style={[styles.brandBadge, { backgroundColor: COLORS.surfaceLight }]}>
          <ShieldCheck color={COLORS.primary} size={28} />
        </View>
        <Text style={styles.authTitle}>{t('enterOtp')}</Text>
        <Text style={styles.authSub}>
          {t('otpSentMessage')} {phone}
        </Text>
      </View>

      <TouchableOpacity
        activeOpacity={1}
        style={styles.otpBoxesRow}
        onPress={() => inputRef.current?.focus()}
      >
        {Array.from({ length: OTP_LENGTH }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.otpBox,
              i < code.length && styles.otpBoxFilled,
              i === code.length && styles.otpBoxActive,
            ]}
          >
            <Text style={styles.otpBoxText}>{code[i] ?? ''}</Text>
          </View>
        ))}
        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={handleChangeCode}
          keyboardType="number-pad"
          maxLength={OTP_LENGTH}
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          autoFocus
          style={styles.otpHiddenInput}
        />
      </TouchableOpacity>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <TouchableOpacity style={styles.primaryButton} onPress={() => handleVerify()} disabled={loading}>
        {loading ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <Text style={styles.primaryButtonText}>{t('verifyCode')}</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.forgotButton} onPress={handleResend} disabled={resending}>
        <Text style={styles.linkText}>{resending ? '...' : t('resendCode')}</Text>
      </TouchableOpacity>
    </AuthScroll>
  );
};

// REGISTRATION SCREEN
const RegisterScreen = ({ onBack }: { onBack: () => void }) => {
  const { t, language } = useLanguage();
  // فارسی: آیکون فیلد سمت راست، متن راست‌چین، دکمه‌ی برگشت سمت راست.
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : null;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const { register } = useAuth();
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    if (!nickname.trim() || phone.trim().length < 10 || !password) {
      setError(t('fillAllFields'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('passwordMismatch'));
      return;
    }
    if (password.length < 8) {
      setError(t('weakPassword'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      await sendOtpApi(phone.trim(), 'register');
      setStep('otp');
    } catch (e: any) {
      setError(isNetworkError(e) ? t('networkError') : e?.message || t('registerFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerified = async (otpToken: string) => {
    setError('');
    setLoading(true);
    try {
      await register(nickname.trim(), phone.trim(), password, otpToken);
    } catch (e: any) {
      setError(isNetworkError(e) ? t('networkError') : e?.message || t('registerFailed'));
      setStep('form');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'otp') {
    return (
      <OtpStep
        phone={phone.trim()}
        purpose="register"
        onVerified={handleVerified}
        onBack={() => setStep('form')}
      />
    );
  }

  return (
    <AuthScroll>
      <TouchableOpacity style={[styles.backButton, rtl && styles.selfEnd]} onPress={onBack}>
        {rtl ? <ArrowRight color={COLORS.text} size={20} /> : <ArrowLeft color={COLORS.text} size={20} />}
      </TouchableOpacity>

      <View style={styles.brandHeader}>
        <View style={[styles.brandBadge, { backgroundColor: COLORS.surfaceLight }]}>
          <User color={COLORS.primary} size={28} />
        </View>
        <Text style={styles.authTitle}>{t('signUp')}</Text>
        <Text style={styles.authSub}>{t('registerSub')}</Text>
      </View>

      <Text style={[styles.fieldLabel, ta]}>{t('fieldNameLabel')}</Text>

      <View style={[styles.inputWrap, rr]}>
        <User color={COLORS.textSecondary} size={20} />
        <TextInput
          placeholder={t('nicknameLabel')}
          placeholderTextColor={COLORS.textSecondary}
          style={[styles.input, ta]}
          value={nickname}
          onChangeText={setNickname}
        />
      </View>

      <Text style={[styles.fieldLabel, ta]}>{t('fieldPhoneLabel')}</Text>

      <View style={[styles.inputWrap, rr]}>
        <Phone color={COLORS.textSecondary} size={20} />
        <TextInput
          placeholder={t('phoneNumber')}
          placeholderTextColor={COLORS.textSecondary}
          style={[styles.input, ta]}
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />
      </View>

      <Text style={[styles.fieldLabel, ta]}>{t('fieldPasswordLabel')}</Text>

      <View style={[styles.inputWrap, rr]}>
        <Lock color={COLORS.textSecondary} size={20} />
        <TextInput
          placeholder={t('password')}
          placeholderTextColor={COLORS.textSecondary}
          secureTextEntry={!showPassword}
          style={[styles.input, ta]}
          autoCapitalize="none"
          value={password}
          onChangeText={setPassword}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
          {showPassword ? (
            <EyeOff color={COLORS.textSecondary} size={19} />
          ) : (
            <Eye color={COLORS.textSecondary} size={19} />
          )}
        </TouchableOpacity>
      </View>

      <Text style={[styles.fieldLabel, ta]}>{t('fieldConfirmLabel')}</Text>

      <View style={[styles.inputWrap, rr]}>
        <Lock color={COLORS.textSecondary} size={20} />
        <TextInput
          placeholder={t('confirmNewPassword')}
          placeholderTextColor={COLORS.textSecondary}
          secureTextEntry={!showPassword}
          style={[styles.input, ta]}
          autoCapitalize="none"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <TouchableOpacity style={styles.primaryButton} onPress={handleContinue} disabled={loading}>
        <GradientFill from="#FF4D15" to="#FF7043" horizontal />
        {loading ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <Text style={styles.primaryButtonText}>{t('continueLabel')}</Text>
        )}
      </TouchableOpacity>

      <View style={[styles.bottomPrompt, rr]}>
        <Text style={styles.promptText}>{t('alreadyHaveAccount')} </Text>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.linkText}>{t('login')}</Text>
        </TouchableOpacity>
      </View>
    </AuthScroll>
  );
};

// RESET PASSWORD SCREEN (3-step: phone -> otp -> new password -> success)
const ResetPasswordScreen = ({ onBack }: { onBack: () => void }) => {
  const { t, language } = useLanguage();
  // فارسی: آیکون فیلد سمت راست، متن راست‌چین، دکمه‌ی برگشت سمت راست.
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : null;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const [step, setStep] = useState<'phone' | 'otp' | 'form' | 'success'>('phone');
  const [phone, setPhone] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendCode = async () => {
    if (phone.trim().length < 10) {
      setError(t('fillAllFields'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      await sendOtpApi(phone.trim(), 'reset');
      setStep('otp');
    } catch (e: any) {
      setError(isNetworkError(e) ? t('networkError') : e?.message || t('registerFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerified = (token: string) => {
    setOtpToken(token);
    setStep('form');
  };

  const handleUpdatePassword = async () => {
    if (!newPassword) {
      setError(t('fillAllFields'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('passwordMismatch'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      await resetPasswordApi(phone.trim(), otpToken, newPassword, confirmPassword);
      setStep('success');
    } catch (e: any) {
      setError(isNetworkError(e) ? t('networkError') : e?.message || t('registerFailed'));
    } finally {
      setLoading(false);
    }
  };

  if (step === 'otp') {
    return (
      <OtpStep
        phone={phone.trim()}
        purpose="reset"
        onVerified={handleVerified}
        onBack={() => setStep('phone')}
      />
    );
  }

  return (
    <AuthScroll>
      {step !== 'success' && (
        <TouchableOpacity style={[styles.backButton, rtl && styles.selfEnd]} onPress={onBack}>
          {rtl ? <ArrowRight color={COLORS.text} size={20} /> : <ArrowLeft color={COLORS.text} size={20} />}
        </TouchableOpacity>
      )}

      {step === 'phone' && (
        <>
          <View style={styles.brandHeader}>
            <View style={[styles.brandBadge, { backgroundColor: COLORS.surfaceLight }]}>
              <Lock color={COLORS.primary} size={28} />
            </View>
            <Text style={styles.authTitle}>{t('resetPasswordTitle')}</Text>
            <Text style={styles.authSub}>{t('resetPasswordSub')}</Text>
          </View>

          <Text style={[styles.fieldLabel, ta]}>{t('fieldPhoneLabel')}</Text>

          <View style={[styles.inputWrap, rr]}>
            <Phone color={COLORS.textSecondary} size={20} />
            <TextInput
              placeholder={t('phoneNumber')}
              placeholderTextColor={COLORS.textSecondary}
              style={[styles.input, ta]}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              autoCapitalize="none"
            />
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity style={styles.primaryButton} onPress={handleSendCode} disabled={loading}>
            <GradientFill from="#FF4D15" to="#FF7043" horizontal />
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.primaryButtonText}>{t('sendResetCode')}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.forgotButton} onPress={onBack}>
            <Text style={styles.linkText}>{t('backToLogin')}</Text>
          </TouchableOpacity>
        </>
      )}

      {step === 'form' && (
        <>
          <View style={styles.brandHeader}>
            <View style={[styles.brandBadge, { backgroundColor: COLORS.surfaceLight }]}>
              <Lock color={COLORS.primary} size={28} />
            </View>
            <Text style={styles.authTitle}>{t('resetPasswordTitle')}</Text>
          </View>

          <Text style={[styles.fieldLabel, ta]}>{t('fieldNewPasswordLabel')}</Text>

          <View style={[styles.inputWrap, rr]}>
            <Lock color={COLORS.textSecondary} size={20} />
            <TextInput
              placeholder={t('newPassword')}
              placeholderTextColor={COLORS.textSecondary}
              secureTextEntry={!showNewPass}
              style={[styles.input, ta]}
              value={newPassword}
              onChangeText={setNewPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setShowNewPass(!showNewPass)}>
              {showNewPass ? (
                <EyeOff color={COLORS.textSecondary} size={19} />
              ) : (
                <Eye color={COLORS.textSecondary} size={19} />
              )}
            </TouchableOpacity>
          </View>

          <Text style={[styles.fieldLabel, ta]}>{t('fieldConfirmLabel')}</Text>

          <View style={[styles.inputWrap, rr]}>
            <Lock color={COLORS.textSecondary} size={20} />
            <TextInput
              placeholder={t('confirmNewPassword')}
              placeholderTextColor={COLORS.textSecondary}
              secureTextEntry={!showConfirmPass}
              style={[styles.input, ta]}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setShowConfirmPass(!showConfirmPass)}>
              {showConfirmPass ? (
                <EyeOff color={COLORS.textSecondary} size={19} />
              ) : (
                <Eye color={COLORS.textSecondary} size={19} />
              )}
            </TouchableOpacity>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity style={styles.primaryButton} onPress={handleUpdatePassword} disabled={loading}>
            <GradientFill from="#FF4D15" to="#FF7043" horizontal />
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.primaryButtonText}>{t('updatePassword')}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.forgotButton} onPress={onBack}>
            <Text style={styles.linkText}>{t('backToLogin')}</Text>
          </TouchableOpacity>
        </>
      )}

      {step === 'success' && (
        <View style={{ alignItems: 'center', paddingTop: 20 }}>
          <View
            style={[
              styles.brandBadge,
              { backgroundColor: COLORS.tertiary, width: 80, height: 80, borderRadius: 40, marginBottom: 24 },
            ]}
          >
            <ShieldCheck color={COLORS.white} size={40} />
          </View>

          <Text style={styles.authTitle}>{t('resetSuccessTitle')}</Text>
          <Text style={[styles.authSub, { marginBottom: 32 }]}>{t('resetSuccessSub')}</Text>

          <TouchableOpacity style={[styles.primaryButton, { width: '100%' }]} onPress={onBack}>
            <Text style={styles.primaryButtonText}>{t('backToLogin')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </AuthScroll>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#FFF3EE',
    borderWidth: 1,
    borderColor: '#F6CDBE',
  },
  demoBtnText: {
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
  },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  selfEnd: { alignSelf: 'flex-end' },
  selfStart: { alignSelf: 'flex-start' },
  brandWord: { color: COLORS.primary },
  underline: { textDecorationLine: 'underline' },
  primaryInner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fieldLabel: { color: '#181615', fontFamily: FONT_FAMILY.bold, fontSize: 13, marginBottom: 8 },
  screen: { flex: 1, backgroundColor: '#F9F7F4' },
  authContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 40,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  brandBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    overflow: 'hidden',
    backgroundColor: '#FF4D15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    shadowColor: '#FF4D15',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  authTitle: { color: '#181615', fontFamily: FONT_FAMILY.bold, fontSize: 24, textAlign: 'center', marginBottom: 6 },
  authSub: { color: '#6B6560', fontFamily: FONT_FAMILY.regular, fontSize: 13, textAlign: 'center', lineHeight: 21, paddingHorizontal: 10 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    height: 54,
    marginBottom: 14,
    borderWidth: 1.2,
    borderColor: '#EFECE6',
    gap: 12,
    shadowColor: '#181615',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  input: {
    flex: 1,
    color: '#181615',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 15,
  },
  errorText: {
    color: COLORS.error,
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13,
    marginBottom: 14,
    textAlign: 'center',
  },
  otpBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 14,
    position: 'relative',
  },
  otpBox: {
    width: 52,
    height: 58,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#EFECE6',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#181615',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  otpBoxFilled: {
    borderColor: '#FF4D15',
    backgroundColor: '#FFF0EB',
  },
  otpBoxActive: {
    borderColor: '#FF4D15',
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
  },
  otpBoxText: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 22,
  },
  otpHiddenInput: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: '100%',
    height: '100%',
    opacity: 0,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    paddingVertical: 8,
    marginBottom: 16,
  },
  registerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 'auto', paddingTop: 28 },
  registerHint: {
    color: '#6B6560',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14,
  },
  linkText: {
    color: '#FF4D15',
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
  },
  primaryButton: {
    borderRadius: 999,
    height: 54,
    overflow: 'hidden',
    backgroundColor: '#FF4D15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#FF4D15',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 4,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    height: 54,
    borderWidth: 1,
    borderColor: '#EFECE6',
    gap: 10,
  },
  secondaryButtonText: {
    color: '#181615',
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 15,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#EFECE6',
  },
  dividerText: {
    color: '#6B6560',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
  },
  bottomPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 28,
  },
  promptText: {
    color: '#6B6560',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14,
  },
});
