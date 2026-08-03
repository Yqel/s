import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

import { getApiErrorMessage } from '@/data/api/httpClient';
import type { EvidenceType, ViajeFlete, ViajeFleteEstado, ViajeFleteEventType, ViajeFleteEvidence } from '@/data/api/realTypes';
import { tripsService } from '@/data/api/tripsService';
import { Colors, Fonts, Spacing } from '@/core/theme';
import { useTheme } from '@/presentation/context/ThemeContext';
import type { RootStackParamList, Trip } from '@/types';

type IconName = keyof typeof Icon.glyphMap;

type DetailRowProps = {
  icon: IconName;
  label: string;
  value: string;
};

type TripAction = {
  eventType: ViajeFleteEventType;
  label: string;
  confirmLabel: string;
  icon: IconName;
  color: string;
};

const StateLabels: Record<ViajeFleteEstado, string> = {
  BORRADOR: 'Borrador',
  COTIZADO: 'Cotizado',
  APROBADO: 'Aprobado',
  ASIGNADO: 'Asignado',
  EN_ORIGEN: 'En origen',
  EN_RAMPA_ORIGEN: 'En rampa origen',
  CARGANDO: 'Cargando',
  CARGADO: 'Cargado',
  EVIDENCIAS_CARGA_PENDIENTES: 'Evidencias pendientes',
  EVIDENCIAS_CARGA_VALIDADAS: 'Evidencias validadas',
  CARTA_PORTE_GENERABLE: 'Carta porte generable',
  DOCUMENTADO: 'Documentado',
  EN_RUTA: 'En ruta',
  EN_DESTINO_AFUERA: 'Fuera de destino',
  EN_DESTINO_ACCESO: 'Acceso destino',
  EN_RAMPA_DESTINO: 'En rampa destino',
  DESCARGANDO: 'Descargando',
  ENTREGADO: 'Entregado',
  CERRADO: 'Cerrado',
  CANCELADO: 'Cancelado',
  INCIDENCIA: 'Incidencia'
};

const EvidenceLabels: Record<EvidenceType, string> = {
  ODOMETRO_INICIAL: 'Odómetro inicial',
  DOCUMENTOS_CARGA: 'Documentos de carga',
  SELLOS_CAJA: 'Sellos de caja',
  TICKET_CASETA: 'Ticket de caseta',
  DOCUMENTOS_DESCARGA: 'Documentos de descarga',
  OTRA: 'Otra evidencia'
};

const EvidenceStatusConfig = {
  uploaded: { label: 'Pendiente de revisión', icon: 'clock-outline' as IconName, color: Colors.warning, bg: Colors.warningLight },
  validated: { label: 'Aprobada', icon: 'check-circle' as IconName, color: Colors.success, bg: Colors.successLight },
  rejected: { label: 'Rechazada', icon: 'close-circle' as IconName, color: Colors.error, bg: Colors.errorLight }
};

const ActionsByState: Partial<Record<ViajeFleteEstado, TripAction[]>> = {
  ASIGNADO: [
    { eventType: 'LLEGADA_ORIGEN', label: 'Llegada origen', confirmLabel: 'marcar llegada al origen', icon: 'map-marker-check', color: Colors.primary },
    { eventType: 'INICIO_RUTA', label: 'Iniciar ruta', confirmLabel: 'iniciar ruta', icon: 'truck-fast', color: Colors.success }
  ],
  EN_ORIGEN: [
    { eventType: 'EN_RAMPA_ORIGEN', label: 'En rampa', confirmLabel: 'marcar entrada a rampa origen', icon: 'warehouse', color: Colors.primary },
    { eventType: 'CONFIRMACION_ORIGEN', label: 'Confirmar origen', confirmLabel: 'confirmar datos de origen', icon: 'clipboard-check', color: Colors.info }
  ],
  EN_RAMPA_ORIGEN: [
    { eventType: 'INICIO_CARGA', label: 'Iniciar carga', confirmLabel: 'iniciar carga', icon: 'package-up', color: Colors.primary },
    { eventType: 'CONFIRMACION_ORIGEN', label: 'Confirmar origen', confirmLabel: 'confirmar datos de origen', icon: 'clipboard-check', color: Colors.info }
  ],
  CARGANDO: [
    { eventType: 'CARGA_COMPLETADA', label: 'Carga completa', confirmLabel: 'completar carga', icon: 'package-check', color: Colors.success }
  ],
  CARGADO: [
    { eventType: 'CARGA_COMPLETADA', label: 'Enviar evidencias', confirmLabel: 'marcar evidencias de carga pendientes', icon: 'file-upload', color: Colors.info }
  ],
  CARTA_PORTE_GENERABLE: [
    { eventType: 'INICIO_RUTA', label: 'Iniciar ruta', confirmLabel: 'iniciar ruta', icon: 'truck-fast', color: Colors.success }
  ],
  DOCUMENTADO: [
    { eventType: 'INICIO_RUTA', label: 'Iniciar ruta', confirmLabel: 'iniciar ruta', icon: 'truck-fast', color: Colors.success }
  ],
  EN_RUTA: [
    { eventType: 'DESTINO_AFUERA', label: 'Llegada destino', confirmLabel: 'marcar llegada fuera de destino', icon: 'map-marker-distance', color: Colors.primary },
    { eventType: 'CONFIRMACION_DESTINO', label: 'Confirmar destino', confirmLabel: 'confirmar datos de destino', icon: 'clipboard-check', color: Colors.info }
  ],
  EN_DESTINO_AFUERA: [
    { eventType: 'DESTINO_ACCESO', label: 'Acceso destino', confirmLabel: 'marcar acceso a destino', icon: 'gate-open', color: Colors.primary }
  ],
  EN_DESTINO_ACCESO: [
    { eventType: 'DESTINO_RAMPA', label: 'En rampa', confirmLabel: 'marcar entrada a rampa destino', icon: 'warehouse', color: Colors.primary }
  ],
  EN_RAMPA_DESTINO: [
    { eventType: 'INICIO_DESCARGA', label: 'Iniciar descarga', confirmLabel: 'iniciar descarga', icon: 'package-down', color: Colors.primary }
  ],
  DESCARGANDO: [
    { eventType: 'DESCARGA_COMPLETADA', label: 'Finalizar entrega', confirmLabel: 'completar descarga y entrega', icon: 'check-circle', color: Colors.success }
  ],
  INCIDENCIA: [
    { eventType: 'REINICIO_RUTA', label: 'Reiniciar ruta', confirmLabel: 'reanudar el viaje', icon: 'restore', color: Colors.success }
  ]
};

function getRawTrip(trip: Trip) {
  return trip.raw as ViajeFlete | undefined;
}

function getEvidenceLabel(type?: string | null) {
  return EvidenceLabels[type as EvidenceType] || type || 'Evidencia';
}

function getEvidenceStatusConfig(status?: string | null) {
  return EvidenceStatusConfig[(status || 'uploaded') as keyof typeof EvidenceStatusConfig] || EvidenceStatusConfig.uploaded;
}

function DetailRow({ icon, label, value }: DetailRowProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.detailIcon, { backgroundColor: colors.inputBg }]}>
        <Icon name={icon} size={wp('4.5%')} color={Colors.primary} />
      </View>
      <View style={styles.detailText}>
        <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.detailValue, { color: colors.text }]}>{value}</Text>
      </View>
    </View>
  );
}

export function TripDetailScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'TripDetail'>>();
  const [trip, setTrip] = useState(route.params.trip);
  const [evidences, setEvidences] = useState<ViajeFleteEvidence[]>([]);
  const [submittingEvent, setSubmittingEvent] = useState<ViajeFleteEventType | null>(null);

  const rawTrip = getRawTrip(trip);
  const currentEstado = rawTrip?.estado;
  const allowedActions = useMemo(() => (currentEstado ? ActionsByState[currentEstado] || [] : []), [currentEstado]);
  const statusLabel = currentEstado ? StateLabels[currentEstado] : trip.status;

  const loadTimeline = useCallback(async () => {
    try {
      const timeline = await tripsService.getTimeline(Number(trip.id));
      setEvidences(timeline.evidencias || []);
    } catch {
      setEvidences([]);
    }
  }, [trip.id]);

  useFocusEffect(
    useCallback(() => {
      loadTimeline();
    }, [loadTimeline])
  );

  const handleAction = useCallback(
    (action: TripAction) => {
      Alert.alert('Confirmar acción', `¿Deseas ${action.confirmLabel}?`, [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            setSubmittingEvent(action.eventType);

            try {
              await tripsService.registerEvent(Number(trip.id), action.eventType, `Registrado desde app móvil: ${action.label}`);
              const updatedTrip = await tripsService.getById(Number(trip.id));
              setTrip(updatedTrip);
              loadTimeline();
              Alert.alert('Evento registrado', 'El viaje fue actualizado correctamente.');
            } catch (requestError) {
              Alert.alert('Error', getApiErrorMessage(requestError));
            } finally {
              setSubmittingEvent(null);
            }
          }
        }
      ]);
    },
    [loadTimeline, trip.id]
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={wp('6%')} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Detalle del Viaje</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.statusCard, { backgroundColor: colors.surface }]}>
          <Text style={styles.tripNumber}>VIAJE #{trip.tripNumber}</Text>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>{statusLabel}</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Ruta</Text>
          <View style={styles.timeline}>
            <View style={styles.timelineItem}>
              <View style={[styles.timelineDot, { backgroundColor: Colors.success }]} />
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineCity, { color: colors.text }]}>
                  {trip.origin.city}, {trip.origin.state}
                </Text>
                <Text style={[styles.timelineTime, { color: colors.textSecondary }]}>
                  Origen · {trip.origin.scheduledTime} hrs
                </Text>
              </View>
            </View>
            <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />
            <View style={styles.timelineItem}>
              <View style={[styles.timelineDot, { backgroundColor: Colors.error }]} />
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineCity, { color: colors.text }]}>
                  {trip.destination.city}, {trip.destination.state}
                </Text>
                <Text style={[styles.timelineTime, { color: colors.textSecondary }]}>
                  Destino · Est. {trip.destination.scheduledTime} hrs
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Información</Text>
          <DetailRow icon="package-variant-closed" label="Tipo de carga" value={trip.cargoType} />
          <DetailRow icon="truck" label="Vehículo" value={`Tracto #${trip.vehicleId}`} />
          <DetailRow icon="calendar" label="Asignado" value={new Date(trip.assignedAt).toLocaleDateString('es-MX')} />
          <DetailRow icon="account" label="Operador" value={trip.operatorName || 'Operador asignado'} />
        </View>

        {allowedActions.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Acciones</Text>
            <View style={styles.actionsGrid}>
              {allowedActions.map((action) => (
                <TouchableOpacity
                  key={action.eventType}
                  style={[styles.actionButton, { backgroundColor: `${action.color}15` }]}
                  onPress={() => handleAction(action)}
                  disabled={Boolean(submittingEvent)}
                >
                  {submittingEvent === action.eventType ? (
                    <ActivityIndicator color={action.color} size="small" />
                  ) : (
                    <Icon name={action.icon} size={wp('7%')} color={action.color} />
                  )}
                  <Text style={[styles.actionText, { color: action.color }]}>{action.label.toUpperCase()}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {evidences.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Evidencias</Text>
            <View style={styles.evidenceList}>
              {evidences.map((evidence) => {
                const status = getEvidenceStatusConfig(evidence.status);

                return (
                  <View key={String(evidence.id)} style={[styles.evidenceItem, { borderColor: colors.border, backgroundColor: colors.inputBg }]}>
                    <View style={[styles.evidenceStatusIcon, { backgroundColor: status.bg }]}>
                      <Icon name={status.icon} size={wp('5%')} color={status.color} />
                    </View>
                    <View style={styles.evidenceInfo}>
                      <Text style={[styles.evidenceTitle, { color: colors.text }]}>{getEvidenceLabel(evidence.evidence_type)}</Text>
                      <Text style={[styles.evidenceStatusText, { color: status.color }]}>{status.label}</Text>
                      {evidence.status === 'rejected' && Boolean(evidence.rejection_reason) && (
                        <Text style={[styles.rejectionReason, { color: colors.textSecondary }]}>Motivo: {evidence.rejection_reason}</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        <View style={styles.secondaryActions}>
          <TouchableOpacity
            style={[styles.secondaryButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => navigation.navigate('LiveTracking', { trip })}
          >
            <Icon name="map-marker-path" size={wp('5%')} color={Colors.primary} />
            <Text style={styles.mapButtonText}>Ver en Mapa</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => navigation.navigate('IncidentReport', { tripId: trip.id })}
          >
            <Icon name="alert-circle" size={wp('5%')} color={Colors.error} />
            <Text style={styles.incidentButtonText}>Reportar Incidencia</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => navigation.navigate('EvidenceUpload', { tripId: trip.id })}
          >
            <Icon name="camera" size={wp('5%')} color={Colors.info} />
            <Text style={styles.evidenceButtonText}>Subir Evidencia</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.vxxl },
  statusCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: Spacing.radiusLg,
    marginBottom: Spacing.md
  },
  tripNumber: { color: Colors.primary, fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold },
  statusBadge: { backgroundColor: Colors.primaryLight, paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs, borderRadius: wp('3%') },
  statusText: { color: Colors.primary, fontSize: wp('3%'), fontWeight: Fonts.weight.semibold },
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
  cardTitle: { fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold, marginBottom: Spacing.md },
  timeline: { paddingLeft: Spacing.sm },
  timelineItem: { flexDirection: 'row', alignItems: 'flex-start' },
  timelineDot: { width: wp('3.5%'), height: wp('3.5%'), borderRadius: wp('1.75%'), marginTop: 4 },
  timelineLine: { width: 2, height: hp('4%'), marginLeft: wp('1.25%') - 1 },
  timelineContent: { marginLeft: Spacing.md, flex: 1 },
  timelineCity: { fontSize: Fonts.size.md, fontWeight: Fonts.weight.semibold },
  timelineTime: { fontSize: Fonts.size.xs, marginTop: 2 },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm, borderBottomWidth: 1 },
  detailIcon: {
    width: wp('10%'),
    height: wp('10%'),
    borderRadius: Spacing.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md
  },
  detailText: { flex: 1 },
  detailLabel: { fontSize: Fonts.size.xs, fontWeight: Fonts.weight.medium },
  detailValue: { fontSize: Fonts.size.md, fontWeight: Fonts.weight.semibold, marginTop: 2 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  actionButton: {
    width: '48%',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: Spacing.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: hp('10%')
  },
  actionText: {
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.bold,
    marginTop: Spacing.xs,
    textAlign: 'center',
    lineHeight: hp('1.8%')
  },
  evidenceList: { gap: Spacing.sm },
  evidenceItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: Spacing.radiusMd,
    padding: Spacing.md
  },
  evidenceStatusIcon: {
    width: wp('10%'),
    height: wp('10%'),
    borderRadius: Spacing.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md
  },
  evidenceInfo: { flex: 1 },
  evidenceTitle: { fontSize: Fonts.size.md, fontWeight: Fonts.weight.semibold },
  evidenceStatusText: { fontSize: Fonts.size.sm, fontWeight: Fonts.weight.bold, marginTop: 2 },
  rejectionReason: { fontSize: Fonts.size.sm, lineHeight: hp('2.2%'), marginTop: Spacing.xs },
  secondaryActions: { gap: Spacing.sm },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
    borderRadius: Spacing.radiusMd,
    borderWidth: 1.5,
    gap: Spacing.sm
  },
  mapButtonText: { color: Colors.primary, fontSize: Fonts.size.md, fontWeight: Fonts.weight.semibold },
  incidentButtonText: { color: Colors.error, fontSize: Fonts.size.md, fontWeight: Fonts.weight.semibold },
  evidenceButtonText: { color: Colors.info, fontSize: Fonts.size.md, fontWeight: Fonts.weight.semibold }
});

export default TripDetailScreen;

