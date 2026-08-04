import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { SafeAreaView } from 'react-native-safe-area-context';

import { directionsService } from '@/data/api/directionsService';
import type { ViajeFlete, ViajeFleteEstado, ViajeFleteMonitoring, ViajeFleteTimeline } from '@/data/api/realTypes';
import { tripsService } from '@/data/api/tripsService';
import { getCurrentDeviceLocation } from '@/core/location/deviceLocation';
import { Colors, Fonts, Spacing } from '@/core/theme';
import { LiveMap } from '@/presentation/components/maps/LiveMap';
import type { RootStackParamList } from '@/types';

const ROUTE_STARTED_STATES: ViajeFleteEstado[] = [
  'EN_RUTA',
  'EN_DESTINO_AFUERA',
  'EN_DESTINO_ACCESO',
  'EN_RAMPA_DESTINO',
  'DESCARGANDO',
  'ENTREGADO',
  'CERRADO'
];

const ROUTE_START_ALLOWED_STATES: ViajeFleteEstado[] = ['CARTA_PORTE_GENERABLE', 'DOCUMENTADO'];

function getRawTripEstado(raw: unknown): ViajeFleteEstado | null {
  const estado = (raw as Partial<ViajeFlete> | null)?.estado;
  return estado || null;
}

export function LiveTrackingScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'LiveTracking'>>();
  const { trip } = route.params;
  const [timeline, setTimeline] = useState<ViajeFleteTimeline | null>(null);
  const [monitoring, setMonitoring] = useState<ViajeFleteMonitoring | null>(null);
  const [routePath, setRoutePath] = useState(trip.routePath || []);
  const [loadingMonitoring, setLoadingMonitoring] = useState(false);
  const [startingTrip, setStartingTrip] = useState(false);
  const [phoneTrackingActive, setPhoneTrackingActive] = useState(false);
  const [routeStarted, setRouteStarted] = useState(() => {
    const estado = getRawTripEstado(trip.raw);
    return estado ? ROUTE_STARTED_STATES.includes(estado) : trip.status === 'active';
  });
  const canStartRoute = useMemo(() => {
    const estado = getRawTripEstado(trip.raw);
    return estado ? ROUTE_START_ALLOWED_STATES.includes(estado) : false;
  }, [trip.raw]);

  const loadTrackingData = useCallback(async (forceSync = false) => {
    setLoadingMonitoring(true);
    try {
      const [timelineData, monitoringData] = await Promise.all([
        tripsService.getTimeline(Number(trip.id)),
        forceSync ? tripsService.syncMonitoring(Number(trip.id)) : tripsService.getMonitoring(Number(trip.id))
      ]);
      setTimeline(timelineData);
      setMonitoring(monitoringData);
    } catch {
      tripsService.getTimeline(Number(trip.id)).then(setTimeline).catch(() => undefined);
    } finally {
      setLoadingMonitoring(false);
    }
  }, [trip.id]);

  useEffect(() => {
    loadTrackingData(true);
    const refreshId = setInterval(() => {
      loadTrackingData(false);
    }, 15000);

    return () => clearInterval(refreshId);
  }, [loadTrackingData]);

  const sendDeviceLocation = useCallback(async () => {
    const location = await getCurrentDeviceLocation();
    if (!location) {
      setPhoneTrackingActive(false);
      return null;
    }

    const monitoringData = await tripsService.sendMobileLocation(Number(trip.id), {
      latitude: location.latitude,
      longitude: location.longitude,
      accuracy: location.accuracy,
      velocidad_kmh: location.speedKmh
    });
    setMonitoring(monitoringData);
    setPhoneTrackingActive(true);
    return location;
  }, [trip.id]);

  useEffect(() => {
    if (trip.status !== 'active') return undefined;

    sendDeviceLocation().catch(() => setPhoneTrackingActive(false));
    const locationRefreshId = setInterval(() => {
      sendDeviceLocation().catch(() => setPhoneTrackingActive(false));
    }, 30000);

    return () => clearInterval(locationRefreshId);
  }, [sendDeviceLocation, trip.status]);

  useEffect(() => {
    if ((trip.routePath || []).length > 1 || !trip.origin.coordinates || !trip.destination.coordinates) {
      setRoutePath(trip.routePath || []);
      return;
    }

    directionsService
      .getDrivingRoute(trip.origin.coordinates, trip.destination.coordinates)
      .then((nextRoutePath) => setRoutePath(nextRoutePath.length > 1 ? nextRoutePath : []))
      .catch(() => setRoutePath([]));
  }, [trip.destination.coordinates, trip.origin.coordinates, trip.routePath]);

  const traveledPath = useMemo(() => {
    const history = monitoring?.history || [];
    return history
      .slice()
      .reverse()
      .filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude))
      .map((point) => ({ latitude: point.latitude, longitude: point.longitude }));
  }, [monitoring?.history]);

  const liveLocation = useMemo(() => {
    const latest = monitoring?.latest;
    if (latest?.latitude && latest?.longitude) {
      return {
        latitude: latest.latitude,
        longitude: latest.longitude,
        speed: latest.velocidad_kmh || undefined,
        heading: timeline?.ubicacion_actual?.heading
      };
    }
    return timeline?.ubicacion_actual || undefined;
  }, [monitoring?.latest, timeline?.ubicacion_actual]);

  const handleStartTrip = async () => {
    setStartingTrip(true);
    try {
      const deviceLocation = await getCurrentDeviceLocation();
      await tripsService.registerEvent(Number(trip.id), 'INICIO_RUTA', 'Viaje iniciado desde mapa móvil', {
        source: 'mobile_live_tracking',
        location: deviceLocation
          ? {
              latitude: deviceLocation.latitude,
              longitude: deviceLocation.longitude,
              accuracy: deviceLocation.accuracy,
              captured_at: deviceLocation.capturedAt,
              provider: 'mobile_device'
            }
          : undefined
      });
      if (deviceLocation) {
        const monitoringData = await tripsService.sendMobileLocation(Number(trip.id), {
          latitude: deviceLocation.latitude,
          longitude: deviceLocation.longitude,
          accuracy: deviceLocation.accuracy,
          velocidad_kmh: deviceLocation.speedKmh
        });
        setMonitoring(monitoringData);
        setPhoneTrackingActive(true);
      }
      await loadTrackingData(true);
      setRouteStarted(true);
      Alert.alert('Viaje iniciado', 'La ruta quedó marcada como iniciada.');
    } catch (error) {
      Alert.alert('No se pudo iniciar', error instanceof Error ? error.message : 'Intenta nuevamente.');
    } finally {
      setStartingTrip(false);
    }
  };

  const latest = monitoring?.latest;
  const latestText = latest?.received_at ? new Date(latest.received_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : 'Sin señal';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={wp('6%')} color={Colors.black} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rastreo en Vivo</Text>
        <View style={styles.headerSpacer} />
      </View>
      <LiveMap
        unitId={trip.vehicleId}
        origin={trip.origin.coordinates}
        destination={trip.destination.coordinates}
        routePath={routePath}
        traveledPath={traveledPath}
        liveLocation={liveLocation}
      />
      <View style={styles.trackingPanel}>
        <View style={styles.trackingMeta}>
          <Text style={styles.trackingLabel}>SkyGuardian</Text>
          <Text style={styles.trackingValue}>
            {monitoring?.status === 'active' ? `Última señal ${latestText}` : 'Sin ubicación reciente'}
          </Text>
          <Text style={styles.trackingHint}>
            {phoneTrackingActive ? 'Respaldo móvil activo' : 'Respaldo móvil pendiente'}
          </Text>
        </View>
        <View style={styles.trackingActions}>
          <TouchableOpacity style={styles.iconAction} onPress={() => loadTrackingData(true)} disabled={loadingMonitoring}>
            {loadingMonitoring ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Icon name="refresh" size={wp('5%')} color={Colors.primary} />
            )}
          </TouchableOpacity>
          {!routeStarted && canStartRoute && (
            <TouchableOpacity style={styles.startButton} onPress={handleStartTrip} disabled={startingTrip}>
              {startingTrip ? <ActivityIndicator size="small" color={Colors.white} /> : <Icon name="play" size={wp('5%')} color={Colors.white} />}
              <Text style={styles.startButtonText}>Iniciar viaje</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.black },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.grayLighter
  },
  backButton: { width: wp('10%'), height: wp('10%'), justifyContent: 'center' },
  headerTitle: { color: Colors.black, fontSize: Fonts.size.lg, fontWeight: Fonts.weight.bold },
  headerSpacer: { width: wp('10%') },
  trackingPanel: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    bottom: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: 16,
    backgroundColor: Colors.white,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 5
  },
  trackingMeta: { flex: 1 },
  trackingLabel: { color: Colors.gray, fontSize: Fonts.size.xs, fontWeight: Fonts.weight.semibold },
  trackingValue: { color: Colors.black, fontSize: Fonts.size.sm, fontWeight: Fonts.weight.bold, marginTop: 2 },
  trackingHint: { color: Colors.gray, fontSize: Fonts.size.xs, fontWeight: Fonts.weight.medium, marginTop: 2 },
  trackingActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  iconAction: {
    width: wp('10%'),
    height: wp('10%'),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: wp('5%'),
    backgroundColor: Colors.primaryLight
  },
  startButton: {
    minHeight: wp('10%'),
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: wp('5%'),
    backgroundColor: Colors.success
  },
  startButtonText: { color: Colors.white, fontSize: Fonts.size.sm, fontWeight: Fonts.weight.bold }
});

export default LiveTrackingScreen;
