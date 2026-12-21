import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';

import { sendOtp as sendOtpApi, verifyOtp as verifyOtpApi } from '../../api/auth';
import { useLanguage } from '../../data/i18n';
import { FONT_FAMILY } from '../../theme/typography';
import { AuthBackButton, AuthPrimaryButton, AuthScroll, authStyles, isNetworkError } from './AuthShared';

const OTP_LENGTH = 5;

export const OtpStep: React.FC<{
  phone: string;
  purpose: 'register' | 'reset';
  onVerified: (token: string) => void;
  onBack: () => void;
}> = ({ phone, purpose, onVerified, onBack }) => {
  const { t, language } = useLanguage();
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

  useEffect(() => {
    if (code.length === OTP_LENGTH && !loading && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      handleVerify(code);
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
      <AuthBackButton rtl={rtl} onPress={onBack} />

      <View style={styles.head}>
        <View style={styles.iconBox}>
          <ShieldCheck size={24} color="#B8320A" strokeWidth={2.1} />
        </View>
        <Text style={styles.title}>{t('verifyCode')}</Text>
        <Text style={authStyles.mutedText}>{phone}</Text>
      </View>

      <TouchableOpacity style={styles.boxRow} activeOpacity={1} onPress={() => inputRef.current?.focus()}>
        {Array.from({ length: OTP_LENGTH }).map((_, i) => (
          <View key={i} style={[styles.box, code.length === i && styles.boxActive]}>
            <Text style={styles.boxText}>{code[i] ?? ''}</Text>
          </View>
        ))}
        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={(txt) => {
            setCode(txt.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH));
            if (error) setError('');
          }}
          keyboardType="number-pad"
          maxLength={OTP_LENGTH}
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          autoFocus
          style={styles.hiddenInput}
        />
      </TouchableOpacity>

      {!!error && <Text style={authStyles.errorText}>{error}</Text>}

      <AuthPrimaryButton label={t('verifyCode')} loading={loading} onPress={() => handleVerify()} />

      <TouchableOpacity style={styles.resendBtn} onPress={handleResend} disabled={resending}>
        <Text style={authStyles.linkText}>{resending ? '...' : t('resendCode')}</Text>
      </TouchableOpacity>
    </AuthScroll>
  );
};

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 8, marginBottom: 28, marginTop: 12 },
  iconBox: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#FCEEE8', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 22, color: '#181615' },
  boxRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 22 },
  box: { width: 52, height: 58, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E5DFD6', alignItems: 'center', justifyContent: 'center' },
  boxActive: { borderColor: '#F24E1E' },
  boxText: { fontFamily: FONT_FAMILY.bold, fontSize: 22, color: '#181615' },
  hiddenInput: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  resendBtn: { alignSelf: 'center', marginTop: 18, padding: 8 },
});

