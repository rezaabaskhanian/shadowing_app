import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputProps,
} from 'react-native';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

export const isNetworkError = (e: any) =>
  e instanceof TypeError || /network request failed/i.test(e?.message || '');

export const AuthScroll: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <KeyboardAvoidingView style={authStyles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView
      style={authStyles.screen}
      contentContainerStyle={authStyles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  </KeyboardAvoidingView>
);

export const AuthBackButton: React.FC<{ rtl: boolean; onPress: () => void }> = ({ rtl, onPress }) => (
  <TouchableOpacity
    style={[authStyles.backBtn, rtl ? authStyles.selfEnd : authStyles.selfStart]}
    onPress={onPress}
    activeOpacity={0.78}
    hitSlop={8}
  >
    {rtl ? <ArrowRight size={19} color="#181615" strokeWidth={2.2} /> : <ArrowLeft size={19} color="#181615" strokeWidth={2.2} />}
  </TouchableOpacity>
);

interface AuthFieldProps extends TextInputProps {
  label: string;
  labelAction?: React.ReactNode;
  icon: React.ReactNode;
  rtl: boolean;
  isPassword?: boolean;
  showPassword?: boolean;
  onTogglePassword?: () => void;
}

export const AuthField: React.FC<AuthFieldProps> = ({
  label,
  labelAction,
  icon,
  rtl,
  isPassword,
  showPassword,
  onTogglePassword,
  style,
  ...rest
}) => (
  <View style={authStyles.fieldBlock}>
    <View style={[authStyles.labelRow, rtl && authStyles.rowReverse]}>
      <Text style={[authStyles.label, rtl ? authStyles.textRight : authStyles.textLeft]}>{label}</Text>
      {labelAction}
    </View>
    <View style={[authStyles.inputWrap, rtl && authStyles.rowReverse]}>
      {icon}
      <TextInput
        placeholderTextColor="#9A9288"
        style={[authStyles.input, rtl ? authStyles.textRight : authStyles.textLeft, style]}
        secureTextEntry={isPassword && !showPassword}
        {...rest}
      />
      {isPassword && onTogglePassword && (
        <TouchableOpacity onPress={onTogglePassword} hitSlop={8} activeOpacity={0.7}>
          {showPassword ? <EyeOff size={18} color="#78716C" /> : <Eye size={18} color="#78716C" />}
        </TouchableOpacity>
      )}
    </View>
  </View>
);

export const AuthPrimaryButton: React.FC<{
  label: string;
  loading?: boolean;
  onPress: () => void;
  rtl?: boolean;
  showArrow?: boolean;
}> = ({ label, loading, onPress, rtl, showArrow }) => (
  <TouchableOpacity
    style={[authStyles.primaryBtn, loading && authStyles.disabled]}
    onPress={onPress}
    disabled={loading}
    activeOpacity={0.86}
  >
    {loading ? (
      <ActivityIndicator color="#181615" />
    ) : (
      <View style={[authStyles.btnInner, rtl && authStyles.rowReverse]}>
        <Text style={authStyles.primaryText}>{label}</Text>
        {showArrow &&
          (rtl ? <ArrowLeft size={17} color="#181615" strokeWidth={2.3} /> : <ArrowRight size={17} color="#181615" strokeWidth={2.3} />)}
      </View>
    )}
  </TouchableOpacity>
);

export const authStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAF8F5' },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 58, paddingBottom: 32 },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  selfEnd: { alignSelf: 'flex-end' },
  selfStart: { alignSelf: 'flex-start' },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F2EFEA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  fieldBlock: { marginBottom: 16, gap: 7 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#181615' },
  inputWrap: {
    height: 50,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DFD6',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium,
    fontSize: 14.5,
    color: '#181615',
    paddingVertical: 0,
  },
  errorText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#DC2626',
    textAlign: 'center',
    marginBottom: 10,
  },
  primaryBtn: {
    height: 50,
    borderRadius: 999,
    backgroundColor: '#F24E1E',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  btnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  primaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  disabled: { opacity: 0.6 },
  linkText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#B8320A' },
  mutedText: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, color: '#6B6560' },
});
