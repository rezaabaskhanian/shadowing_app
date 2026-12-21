import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Lock, Phone } from 'lucide-react-native';

import { resetPassword as resetPasswordApi, sendOtp as sendOtpApi } from '../../api/auth';
import { useLanguage } from '../../data/i18n';
import { FONT_FAMILY } from '../../theme/typography';
import { AuthBackButton, AuthField, AuthPrimaryButton, AuthScroll, authStyles, isNetworkError } from './AuthShared';
import { OtpStep } from './OtpStep';

export const ResetPasswordScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const [step, setStep] = useState<'phone' | 'otp' | 'form' | 'success'>('phone');
  const [phone, setPhone] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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

  const handleUpdate = async () => {
    if (!newPassword) { setError(t('fillAllFields')); return; }
    if (newPassword !== confirmPassword) { setError(t('passwordMismatch')); return; }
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
        onVerified={(tok) => { setOtpToken(tok); setStep('form'); }}
        onBack={() => setStep('phone')}
      />
    );
  }

  return (
    <AuthScroll>
      {step !== 'success' && <AuthBackButton rtl={rtl} onPress={onBack} />}

      {step === 'phone' && (
        <>
          <View style={styles.head}>
            <Text style={[styles.title, rtl ? authStyles.textRight : authStyles.textLeft]}>{t('resetPasswordTitle')}</Text>
            <Text style={[authStyles.mutedText, rtl ? authStyles.textRight : authStyles.textLeft]}>{t('resetPasswordSub')}</Text>
          </View>
          <AuthField
            label={t('fieldPhoneLabel')}
            placeholder={t('phoneNumber')}
            icon={<Phone size={18} color="#78716C" />}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            autoCapitalize="none"
            rtl={rtl}
          />
          {!!error && <Text style={authStyles.errorText}>{error}</Text>}
          <AuthPrimaryButton label={t('continueLabel')} loading={loading} onPress={handleSendCode} />
        </>
      )}

      {step === 'form' && (
        <>
          <View style={styles.head}>
            <Text style={[styles.title, rtl ? authStyles.textRight : authStyles.textLeft]}>{t('resetPasswordTitle')}</Text>
          </View>
          <AuthField
            label={t('fieldPasswordLabel')}
            placeholder={t('password')}
            icon={<Lock size={18} color="#78716C" />}
            isPassword
            showPassword={showNew}
            onTogglePassword={() => setShowNew((v) => !v)}
            value={newPassword}
            onChangeText={setNewPassword}
            autoCapitalize="none"
            rtl={rtl}
          />
          <AuthField
            label={t('fieldConfirmLabel')}
            placeholder={t('confirmNewPassword')}
            icon={<Lock size={18} color="#78716C" />}
            isPassword
            showPassword={showConfirm}
            onTogglePassword={() => setShowConfirm((v) => !v)}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            autoCapitalize="none"
            rtl={rtl}
          />
          {!!error && <Text style={authStyles.errorText}>{error}</Text>}
          <AuthPrimaryButton label={t('continueLabel')} loading={loading} onPress={handleUpdate} />
        </>
      )}

      {step === 'success' && (
        <View style={styles.successWrap}>
          <CheckCircle2 size={46} color="#0E7C5B" strokeWidth={1.8} />
          <Text style={styles.title}>{rtl ? 'رمز عبور تغییر کرد' : 'Password updated'}</Text>
          <View style={styles.full}>
            <AuthPrimaryButton label={t('login')} onPress={onBack} />
          </View>
        </View>
      )}
    </AuthScroll>
  );
};

const styles = StyleSheet.create({
  head: { gap: 6, marginBottom: 24 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 22, color: '#181615' },
  successWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingBottom: 60 },
  full: { width: '100%', marginTop: 8 },
});

