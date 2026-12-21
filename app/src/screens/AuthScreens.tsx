import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AudioLines, Lock, Mic, Phone, User, X } from 'lucide-react-native';

import { sendOtp as sendOtpApi } from '../api/auth';
import { useAuth } from '../data/AuthContext';
import { useLanguage } from '../data/i18n';
import { FONT_FAMILY } from '../theme/typography';
import { AuthBackButton, AuthField, AuthPrimaryButton, AuthScroll, authStyles, isNetworkError } from './Auth/AuthShared';
import { OtpStep } from './Auth/OtpStep';
import { ResetPasswordScreen } from './Auth/ResetPasswordScreen';
import { GuestDemoScreen } from './GuestDemoScreen';

type AuthMode = 'login' | 'register' | 'reset' | 'demo';

export const AuthScreens: React.FC<{ initialMode?: AuthMode; onClose?: () => void }> = ({
  initialMode = 'login',
  onClose,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const content =
    mode === 'demo' ? (
      <GuestDemoScreen onClose={() => (onClose ? onClose() : setMode('login'))} onStartRegister={() => setMode('register')} />
    ) : mode === 'register' ? (
      <RegisterScreen onBack={() => (onClose ? onClose() : setMode('login'))} onGoLogin={() => setMode('login')} />
    ) : mode === 'reset' ? (
      <ResetPasswordScreen onBack={() => setMode('login')} />
    ) : (
      <LoginScreen onRegister={() => setMode('register')} onReset={() => setMode('reset')} onTryDemo={() => setMode('demo')} />
    );

  if (!onClose) return content;
  return (
    <View style={styles.flex1}>
      {content}
      <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.8}>
        <X size={18} color="#3F3B37" strokeWidth={2.2} />
      </TouchableOpacity>
    </View>
  );
};

const LoginScreen: React.FC<{ onRegister: () => void; onReset: () => void; onTryDemo: () => void }> = ({
  onRegister, onReset, onTryDemo,
}) => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? authStyles.rowReverse : undefined;
  const ta = rtl ? authStyles.textRight : authStyles.textLeft;
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!phone.trim() || !password) { setError(t('fillAllFields')); return; }
    setError(''); setLoading(true);
    try { await login(phone.trim(), password); }
    catch (e: any) { setError(isNetworkError(e) ? t('networkError') : e?.message || t('loginFailed')); }
    finally { setLoading(false); }
  };

  return (
    <AuthScroll>
      <View style={[styles.loginHead, rtl ? styles.alignEnd : styles.alignStart]}>
        <View style={styles.brandSquare}>
          <AudioLines size={24} color="#181615" strokeWidth={2.3} />
        </View>
        <Text style={[styles.title, ta]}>
          {t('welcomeBack').replace('LingoFlow', '')}
          <Text style={styles.brand}>LingoFlow</Text>
        </Text>
        <Text style={[styles.sub, ta]}>{t('loginSub')}</Text>
      </View>

      <AuthField label={t('fieldPhoneLabel')} placeholder={t('phoneNumber')} icon={<Phone size={18} color="#78716C" />} keyboardType="phone-pad" value={phone} onChangeText={setPhone} autoCapitalize="none" rtl={rtl} />
      <AuthField
        label={t('fieldPasswordLabel')}
        labelAction={
          <TouchableOpacity onPress={onReset} hitSlop={8}>
            <Text style={authStyles.linkText}>{t('forgotPassword')}</Text>
          </TouchableOpacity>
        }
        placeholder={t('password')}
        icon={<Lock size={18} color="#78716C" />}
        isPassword
        showPassword={showPassword}
        onTogglePassword={() => setShowPassword((v) => !v)}
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        rtl={rtl}
      />

      {!!error && <Text style={authStyles.errorText}>{error}</Text>}

      <AuthPrimaryButton label={t('login')} loading={loading} onPress={handleLogin} rtl={rtl} showArrow />

      <TouchableOpacity style={[styles.demoBtn, rr]} onPress={onTryDemo} activeOpacity={0.82}>
        <Mic size={16} color="#B8320A" strokeWidth={2.2} />
        <Text style={styles.demoText}>{rtl ? 'اول بدون ثبت‌نام ۱ دقیقه امتحان کن' : 'Try 1-min Demo Without Signup'}</Text>
      </TouchableOpacity>

      <View style={[styles.bottomRow, rr]}>
        <Text style={authStyles.mutedText}>{t('noAccountYet')}</Text>
        <TouchableOpacity onPress={onRegister} hitSlop={8}>
          <Text style={[authStyles.linkText, styles.underline]}>{t('signUp')}</Text>
        </TouchableOpacity>
      </View>
    </AuthScroll>
  );
};

const RegisterScreen: React.FC<{ onBack: () => void; onGoLogin: () => void }> = ({ onBack, onGoLogin }) => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? authStyles.rowReverse : undefined;
  const ta = rtl ? authStyles.textRight : authStyles.textLeft;
  const { register } = useAuth();
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    if (!nickname.trim() || phone.trim().length < 10 || !password) { setError(t('fillAllFields')); return; }
    if (password !== confirmPassword) { setError(t('passwordMismatch')); return; }
    if (password.length < 8) { setError(t('weakPassword')); return; }
    setError(''); setLoading(true);
    try { await sendOtpApi(phone.trim(), 'register'); setStep('otp'); }
    catch (e: any) { setError(isNetworkError(e) ? t('networkError') : e?.message || t('registerFailed')); }
    finally { setLoading(false); }
  };

  const handleVerified = async (otpToken: string) => {
    setError(''); setLoading(true);
    try { await register(nickname.trim(), phone.trim(), password, otpToken); }
    catch (e: any) { setError(isNetworkError(e) ? t('networkError') : e?.message || t('registerFailed')); setStep('form'); }
    finally { setLoading(false); }
  };

  if (step === 'otp') return <OtpStep phone={phone.trim()} purpose="register" onVerified={handleVerified} onBack={() => setStep('form')} />;

  return (
    <AuthScroll>
      <AuthBackButton rtl={rtl} onPress={onBack} />
      <View style={styles.regHead}>
        <Text style={[styles.title, ta]}>{t('signUp')}</Text>
        <Text style={[styles.sub, ta]}>{t('registerSub')}</Text>
      </View>

      <AuthField label={t('fieldNameLabel')} placeholder={t('nicknameLabel')} icon={<User size={18} color="#78716C" />} value={nickname} onChangeText={setNickname} rtl={rtl} />
      <AuthField label={t('fieldPhoneLabel')} placeholder={t('phoneNumber')} icon={<Phone size={18} color="#78716C" />} keyboardType="phone-pad" value={phone} onChangeText={setPhone} autoCapitalize="none" rtl={rtl} />
      <AuthField label={t('fieldPasswordLabel')} placeholder={t('password')} icon={<Lock size={18} color="#78716C" />} isPassword showPassword={showPassword} onTogglePassword={() => setShowPassword((v) => !v)} value={password} onChangeText={setPassword} autoCapitalize="none" rtl={rtl} />
      <AuthField label={t('fieldConfirmLabel')} placeholder={t('confirmNewPassword')} icon={<Lock size={18} color="#78716C" />} isPassword showPassword={showConfirm} onTogglePassword={() => setShowConfirm((v) => !v)} value={confirmPassword} onChangeText={setConfirmPassword} autoCapitalize="none" rtl={rtl} />

      {!!error && <Text style={authStyles.errorText}>{error}</Text>}

      <AuthPrimaryButton label={rtl ? 'ایجاد حساب و ادامه' : t('continueLabel')} loading={loading} onPress={handleContinue} rtl={rtl} showArrow />

      <View style={[styles.bottomRow, rr]}>
        <Text style={authStyles.mutedText}>{t('alreadyHaveAccount')}</Text>
        <TouchableOpacity onPress={onGoLogin} hitSlop={8}>
          <Text style={[authStyles.linkText, styles.underline]}>{t('login')}</Text>
        </TouchableOpacity>
      </View>
    </AuthScroll>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  closeBtn: { position: 'absolute', top: 50, left: 20, width: 36, height: 36, borderRadius: 18, backgroundColor: '#F2EFEA', alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  loginHead: { gap: 8, marginTop: 18, marginBottom: 30 },
  regHead: { gap: 6, marginBottom: 24 },
  brandSquare: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 25, color: '#181615' },
  brand: { color: '#B8320A' },
  sub: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 21, color: '#6B6560' },
  demoBtn: { height: 48, borderRadius: 999, backgroundColor: '#FCEEE8', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12 },
  demoText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#B8320A' },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 'auto', paddingTop: 28 },
  underline: { textDecorationLine: 'underline' },
});
