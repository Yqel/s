import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

import { getApiErrorMessage } from '@/data/api/httpClient';
import { Colors, Fonts, Spacing } from '@/core/theme';
import { useAuth } from '@/presentation/context/AuthContext';

const smtLogo = require('../../../../assets/smt-logo.png');

export function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secureText, setSecureText] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleLogin = useCallback(async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Campos requeridos', 'Ingresa tu usuario y contraseña');
      return;
    }

    setLoading(true);

    try {
      await login(email.trim(), password);
    } catch (error) {
      Alert.alert('No se pudo iniciar sesión', getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [email, login, password]);

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoContainer}>
            <Image source={smtLogo} style={styles.logoImage} resizeMode="contain" />
          </View>

          <View style={styles.formContainer}>
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Usuario o Correo</Text>
              <View style={styles.inputContainer}>
                <Icon name="account-outline" size={wp('5.5%')} color={Colors.grayLight} />
                <TextInput
                  style={styles.input}
                  placeholder="operador@smt.com"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
            </View>

            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Contraseña</Text>
              <View style={styles.inputContainer}>
                <Icon name="lock-outline" size={wp('5.5%')} color={Colors.grayLight} />
                <TextInput
                  style={styles.input}
                  placeholder="********"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={secureText}
                />
                <TouchableOpacity onPress={() => setSecureText((currentValue) => !currentValue)}>
                  <Icon name={secureText ? 'eye-off-outline' : 'eye-outline'} size={wp('5.5%')} color={Colors.grayLight} />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={styles.loginButton} onPress={handleLogin} disabled={loading} activeOpacity={0.8}>
              {loading ? (
                <ActivityIndicator color={Colors.black} size="small" />
              ) : (
                <Text style={styles.loginButtonText}>Iniciar Sesión</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.forgotButton}>
              <Text style={styles.forgotText}>¿Olvidaste tu contraseña? Contacta a soporte</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.black },
  keyboardView: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.vxl
  },
  logoContainer: { alignItems: 'center', marginBottom: Spacing.vxxl },
  logoImage: { width: wp('44%'), height: wp('44%') },
  formContainer: { width: '100%' },
  inputWrapper: { marginBottom: Spacing.md },
  inputLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
    marginBottom: Spacing.xs
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: Spacing.minInputHeight,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm
  },
  input: {
    flex: 1,
    color: Colors.white,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.medium
  },
  loginButton: {
    height: Spacing.minButtonHeight,
    backgroundColor: Colors.primary,
    borderRadius: Spacing.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.md,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5
  },
  loginButtonText: {
    color: Colors.black,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.bold
  },
  forgotButton: { marginTop: Spacing.lg, alignItems: 'center' },
  forgotText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: Fonts.size.sm,
    lineHeight: hp('2.5%'),
    textAlign: 'center'
  }
});

export default LoginScreen;

