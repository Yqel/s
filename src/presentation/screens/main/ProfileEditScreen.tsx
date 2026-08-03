import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getApiErrorMessage } from '@/data/api/httpClient';
import { profileService } from '@/data/api/profileService';
import { Colors, Fonts, Spacing } from '@/core/theme';
import { useAuth } from '@/presentation/context/AuthContext';
import { useTheme } from '@/presentation/context/ThemeContext';
import type { OperatorProfile, RootStackParamList } from '@/types';

type FormState = {
  fullName: string;
  rfc: string;
  curp: string;
  nss: string;
  birthDate: string;
  fullAddress: string;
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }
        ]}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        autoCapitalize="characters"
      />
    </View>
  );
}

function buildFallback(user: ReturnType<typeof useAuth>['user']): OperatorProfile {
  return {
    id: String(user?.id || ''),
    fullName: user?.fullName || 'Operador SMT',
    email: user?.email || '',
    phone: 'Sin teléfono registrado',
    role: 'Operador de Transporte',
    employeeId: user?.id ? `OP-${user.id}` : 'OP-SMT',
    licenseNumber: 'Sin licencia registrada',
    licenseExpiry: 'Sin vencimiento registrado'
  };
}

export function ProfileEditScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors } = useTheme();
  const { user } = useAuth();
  const [profile, setProfile] = useState<OperatorProfile | null>(null);
  const [form, setForm] = useState<FormState>({
    fullName: '',
    rfc: '',
    curp: '',
    nss: '',
    birthDate: '',
    fullAddress: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    profileService
      .getByUserId(user.id, buildFallback(user))
      .then((nextProfile) => {
        setProfile(nextProfile);
        setForm({
          fullName: nextProfile.fullName || '',
          rfc: nextProfile.rfc || '',
          curp: nextProfile.curp || '',
          nss: nextProfile.nss || '',
          birthDate: nextProfile.birthDate ? nextProfile.birthDate.slice(0, 10) : '',
          fullAddress: nextProfile.fullAddress || ''
        });
      })
      .catch((error) => Alert.alert('Perfil', getApiErrorMessage(error)));
  }, [user]);

  const updateForm = useCallback((key: keyof FormState, value: string) => {
    setForm((currentForm) => ({ ...currentForm, [key]: value }));
  }, []);

  const handleSave = useCallback(async () => {
    if (!profile?.personalDataId) {
      Alert.alert('Perfil', 'No se encontró el registro personal del operador.');
      return;
    }

    if (!form.fullName.trim()) {
      Alert.alert('Campo requerido', 'Ingresa tu nombre completo.');
      return;
    }

    setSaving(true);

    try {
      await profileService.updatePersonalData(
        profile.personalDataId,
        {
          name: form.fullName.trim(),
          rfc: form.rfc.trim().toUpperCase() || null,
          curp: form.curp.trim().toUpperCase() || null,
          nss: form.nss.trim() || null,
          birth_date: form.birthDate.trim() || null,
          full_address: form.fullAddress.trim() || null
        },
        profile
      );
      Alert.alert('Perfil actualizado', 'Tu información personal fue guardada correctamente.', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      Alert.alert('No se pudo guardar', getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }, [form, navigation, profile]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboard}>
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={wp('6%')} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Editar Información</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Field label="Nombre completo" value={form.fullName} onChangeText={(value) => updateForm('fullName', value)} />
            <Field label="RFC" value={form.rfc} onChangeText={(value) => updateForm('rfc', value)} placeholder="13 caracteres" />
            <Field label="CURP" value={form.curp} onChangeText={(value) => updateForm('curp', value)} placeholder="18 caracteres" />
            <Field label="NSS" value={form.nss} onChangeText={(value) => updateForm('nss', value)} placeholder="11 dígitos" />
            <Field label="Fecha de nacimiento" value={form.birthDate} onChangeText={(value) => updateForm('birthDate', value)} placeholder="YYYY-MM-DD" />
            <Field
              label="Dirección"
              value={form.fullAddress}
              onChangeText={(value) => updateForm('fullAddress', value)}
              multiline
            />
          </View>

          <TouchableOpacity style={[styles.saveButton, { opacity: saving ? 0.7 : 1 }]} onPress={handleSave} disabled={saving}>
            <Text style={styles.saveButtonText}>{saving ? 'Guardando...' : 'Guardar cambios'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  keyboard: { flex: 1 },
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
  content: { padding: Spacing.lg, paddingBottom: Spacing.vxxl },
  card: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md
  },
  field: { marginBottom: Spacing.md },
  label: { fontSize: Fonts.size.sm, fontWeight: Fonts.weight.semibold, marginBottom: Spacing.xs },
  input: {
    borderWidth: 1,
    borderRadius: Spacing.radiusMd,
    minHeight: Spacing.minInputHeight,
    paddingHorizontal: Spacing.md,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.medium
  },
  inputMultiline: {
    minHeight: 110,
    paddingTop: Spacing.md
  },
  saveButton: {
    backgroundColor: Colors.primary,
    height: Spacing.minButtonHeight,
    borderRadius: Spacing.radiusMd,
    justifyContent: 'center',
    alignItems: 'center'
  },
  saveButtonText: { color: Colors.black, fontSize: Fonts.size.lg, fontWeight: Fonts.weight.bold }
});

export default ProfileEditScreen;

