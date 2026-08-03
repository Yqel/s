import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authService } from '@/data/api/authService';
import { getApiErrorMessage } from '@/data/api/httpClient';
import { Colors, Fonts, Spacing } from '@/core/theme';
import { useAuth } from '@/presentation/context/AuthContext';
import { useTheme } from '@/presentation/context/ThemeContext';
import type { RootStackParamList } from '@/types';

export function SecurityScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors } = useTheme();
  const { user } = useAuth();
  const [sending, setSending] = useState(false);

  const handleResetPassword = useCallback(async () => {
    if (!user?.email) {
      Alert.alert('Seguridad', 'Tu usuario no tiene correo registrado.');
      return;
    }

    setSending(true);

    try {
      await authService.requestPasswordReset(user.email);
      Alert.alert('Correo enviado', 'Te enviamos un enlace para restablecer tu contraseña.');
    } catch (error) {
      Alert.alert('No se pudo enviar', getApiErrorMessage(error));
    } finally {
      setSending(false);
    }
  }, [user?.email]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={wp('6%')} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Seguridad</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.iconCircle}>
            <Icon name="shield-lock-outline" size={wp('9%')} color={Colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Contraseña</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            Por seguridad, el cambio de contraseña se realiza mediante un enlace enviado al correo registrado.
          </Text>
          <Text style={[styles.email, { color: colors.text }]}>{user?.email || 'Sin correo registrado'}</Text>
          <TouchableOpacity style={[styles.button, { opacity: sending ? 0.7 : 1 }]} onPress={handleResetPassword} disabled={sending}>
            <Text style={styles.buttonText}>{sending ? 'Enviando...' : 'Enviar enlace de recuperación'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1
  },
  backButton: { width: wp('10%'), height: wp('10%'), justifyContent: 'center' },
  headerTitle: { fontSize: Fonts.size.lg, fontWeight: Fonts.weight.bold },
  headerSpacer: { width: wp('10%') },
  content: { padding: Spacing.lg },
  card: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
    alignItems: 'center'
  },
  iconCircle: {
    width: wp('18%'),
    height: wp('18%'),
    borderRadius: wp('9%'),
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md
  },
  title: { fontSize: Fonts.size.xl, fontWeight: Fonts.weight.bold },
  description: {
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
    textAlign: 'center',
    marginTop: Spacing.sm,
    lineHeight: 22
  },
  email: { fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold, marginTop: Spacing.lg },
  button: {
    backgroundColor: Colors.primary,
    height: Spacing.minButtonHeight,
    borderRadius: Spacing.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    alignSelf: 'stretch'
  },
  buttonText: { color: Colors.black, fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold }
});

export default SecurityScreen;

