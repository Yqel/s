import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  Alert,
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
import type { ViajeFleteEventType } from '@/data/api/realTypes';
import { tripsService } from '@/data/api/tripsService';
import { Colors, Fonts, Spacing } from '@/core/theme';
import { useTheme } from '@/presentation/context/ThemeContext';
import type { RootStackParamList } from '@/types';

enum IncidentType {
  ACCIDENT = 'ACCIDENT',
  MECHANICAL_FAILURE = 'MECHANICAL_FAILURE',
  TRAFFIC_DELAY = 'TRAFFIC_DELAY',
  CARGO_DAMAGE = 'CARGO_DAMAGE',
  THEFT = 'THEFT',
  WEATHER_ISSUE = 'WEATHER_ISSUE',
  DOCUMENT_ISSUE = 'DOCUMENT_ISSUE',
  CUSTOMER_NOT_AVAILABLE = 'CUSTOMER_NOT_AVAILABLE',
  WRONG_ADDRESS = 'WRONG_ADDRESS',
  OTHER = 'OTHER'
}

const IncidentTypeLabels: Record<IncidentType, string> = {
  [IncidentType.ACCIDENT]: 'Accidente Vial',
  [IncidentType.MECHANICAL_FAILURE]: 'Falla Mecánica',
  [IncidentType.TRAFFIC_DELAY]: 'Retraso por Tráfico',
  [IncidentType.CARGO_DAMAGE]: 'Daño en Carga',
  [IncidentType.THEFT]: 'Robo / Asalto',
  [IncidentType.WEATHER_ISSUE]: 'Condiciones Climáticas',
  [IncidentType.DOCUMENT_ISSUE]: 'Problema Documental',
  [IncidentType.CUSTOMER_NOT_AVAILABLE]: 'Cliente No Disponible',
  [IncidentType.WRONG_ADDRESS]: 'Dirección Incorrecta',
  [IncidentType.OTHER]: 'Otro'
};

const IncidentEventMap: Record<IncidentType, ViajeFleteEventType> = {
  [IncidentType.ACCIDENT]: 'FALLA_MECANICA',
  [IncidentType.MECHANICAL_FAILURE]: 'FALLA_MECANICA',
  [IncidentType.TRAFFIC_DELAY]: 'TRAFICO',
  [IncidentType.CARGO_DAMAGE]: 'FALLA_MECANICA',
  [IncidentType.THEFT]: 'PARADA_DESCANSO',
  [IncidentType.WEATHER_ISSUE]: 'TRAFICO',
  [IncidentType.DOCUMENT_ISSUE]: 'PARADA_DESCANSO',
  [IncidentType.CUSTOMER_NOT_AVAILABLE]: 'PARADA_DESCANSO',
  [IncidentType.WRONG_ADDRESS]: 'PARADA_DESCANSO',
  [IncidentType.OTHER]: 'PARADA_DESCANSO'
};

enum IncidentSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

const IncidentSeverityLabels: Record<IncidentSeverity, string> = {
  [IncidentSeverity.LOW]: 'Baja',
  [IncidentSeverity.MEDIUM]: 'Media',
  [IncidentSeverity.HIGH]: 'Alta',
  [IncidentSeverity.CRITICAL]: 'Crítica'
};

const IncidentSeverityColors: Record<IncidentSeverity, { bg: string; text: string }> = {
  [IncidentSeverity.LOW]: { bg: '#DBEAFE', text: '#1E40AF' },
  [IncidentSeverity.MEDIUM]: { bg: '#FEF3C7', text: '#92400E' },
  [IncidentSeverity.HIGH]: { bg: '#FEE2E2', text: '#991B1B' },
  [IncidentSeverity.CRITICAL]: { bg: '#FECACA', text: '#7F1D1D' }
};

export function IncidentReportScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'IncidentReport'>>();
  const { tripId } = route.params;

  const [selectedType, setSelectedType] = useState<IncidentType | null>(null);
  const [selectedSeverity, setSelectedSeverity] = useState<IncidentSeverity>(IncidentSeverity.MEDIUM);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = useCallback(async () => {
    if (!selectedType) {
      Alert.alert('Campo requerido', 'Selecciona el tipo de incidencia');
      return;
    }

    if (description.trim().length < 10) {
      Alert.alert('Descripción muy corta', 'Mínimo 10 caracteres');
      return;
    }

    setSubmitting(true);

    try {
      await tripsService.registerEvent(Number(tripId), IncidentEventMap[selectedType], description.trim(), {
        incident_type: selectedType,
        incident_label: IncidentTypeLabels[selectedType],
        severity: selectedSeverity,
        severity_label: IncidentSeverityLabels[selectedSeverity],
        reported_from: 'mobile_app'
      });

      Alert.alert('Incidencia reportada', 'Tu reporte fue registrado correctamente.', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (requestError) {
      Alert.alert('Error', getApiErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }, [description, navigation, selectedSeverity, selectedType, tripId]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={wp('6%')} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Reportar Incidencia</Text>
          <View style={styles.headerSpacer} />
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Tipo de incidencia *</Text>
            <View style={styles.typeGrid}>
              {Object.values(IncidentType).map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeButton,
                    {
                      backgroundColor: selectedType === type ? `${Colors.primary}20` : colors.inputBg,
                      borderColor: selectedType === type ? Colors.primary : colors.border
                    }
                  ]}
                  onPress={() => setSelectedType(type)}
                >
                  <Text
                    style={[
                      styles.typeText,
                      {
                        color: selectedType === type ? Colors.primary : colors.text,
                        fontWeight: selectedType === type ? '700' : '500'
                      }
                    ]}
                  >
                    {IncidentTypeLabels[type]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Severidad *</Text>
            <View style={styles.severityRow}>
              {Object.values(IncidentSeverity).map((severity) => {
                const severityColors = IncidentSeverityColors[severity];

                return (
                  <TouchableOpacity
                    key={severity}
                    style={[
                      styles.severityButton,
                      {
                        backgroundColor: selectedSeverity === severity ? severityColors.bg : colors.inputBg,
                        borderColor: selectedSeverity === severity ? severityColors.text : colors.border,
                        borderWidth: selectedSeverity === severity ? 2 : 1
                      }
                    ]}
                    onPress={() => setSelectedSeverity(severity)}
                  >
                    <Text
                      style={[
                        styles.severityText,
                        {
                          color: selectedSeverity === severity ? severityColors.text : colors.textSecondary,
                          fontWeight: selectedSeverity === severity ? '700' : '500'
                        }
                      ]}
                    >
                      {IncidentSeverityLabels[severity]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Descripción *</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border }]}
              placeholder="Describe lo ocurrido con detalle..."
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              value={description}
              onChangeText={setDescription}
              maxLength={500}
            />
            <Text style={[styles.charCount, { color: colors.textSecondary }]}>{description.length}/500</Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Evidencia fotográfica</Text>
            <TouchableOpacity style={styles.photoButton} onPress={() => navigation.navigate('EvidenceUpload', { tripId })}>
              <Icon name="camera-plus" size={wp('8%')} color={Colors.primary} />
              <Text style={styles.photoText}>Tomar foto</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[styles.submitButton, { opacity: submitting ? 0.7 : 1 }]} onPress={handleSubmit} disabled={submitting}>
            <Text style={styles.submitButtonText}>{submitting ? 'Enviando...' : 'Reportar Incidencia'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  keyboardView: { flex: 1 },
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
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.vxxl },
  card: {
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1
  },
  sectionTitle: { fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold, marginBottom: Spacing.md },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  typeButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
    minWidth: wp('38%')
  },
  typeText: { fontSize: Fonts.size.sm, textAlign: 'center' },
  severityRow: { flexDirection: 'row', gap: Spacing.sm },
  severityButton: { flex: 1, paddingVertical: Spacing.sm, borderRadius: Spacing.radiusMd, alignItems: 'center' },
  severityText: { fontSize: Fonts.size.sm },
  textArea: {
    borderWidth: 1,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md,
    fontSize: Fonts.size.md,
    minHeight: hp('15%'),
    lineHeight: hp('2.5%')
  },
  charCount: { fontSize: Fonts.size.xs, textAlign: 'right', marginTop: Spacing.xs },
  photoButton: {
    borderWidth: 2,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    borderRadius: Spacing.radiusLg,
    padding: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center'
  },
  photoText: { color: Colors.primary, fontSize: Fonts.size.md, fontWeight: Fonts.weight.semibold, marginTop: Spacing.sm },
  submitButton: {
    backgroundColor: Colors.error,
    height: Spacing.minButtonHeight,
    borderRadius: Spacing.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.md
  },
  submitButtonText: { color: Colors.white, fontSize: Fonts.size.lg, fontWeight: Fonts.weight.bold }
});

export default IncidentReportScreen;

