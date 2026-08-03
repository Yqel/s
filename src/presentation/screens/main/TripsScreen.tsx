import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Image, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

import { getApiErrorMessage } from '@/data/api/httpClient';
import { notificationsService } from '@/data/api/notificationsService';
import { tripsService } from '@/data/api/tripsService';
import { Colors, Fonts, Spacing } from '@/core/theme';
import type { RootStackParamList, Trip } from '@/types';

const smtLogo = require('../../../../assets/smt-logo.png');

const StatusConfig: Record<Trip['status'], { label: string; color: string; bgColor: string }> = {
  active: { label: 'En ruta', color: Colors.success, bgColor: Colors.successLight },
  pending: { label: 'Pendiente', color: Colors.warning, bgColor: Colors.warningLight },
  completed: { label: 'Completado', color: Colors.info, bgColor: Colors.infoLight },
  cancelled: { label: 'Cancelado', color: Colors.error, bgColor: Colors.errorLight }
};

function StatBox({ number, label }: { number: number; label: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statNumber}>{number}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function TripCard({ trip, onPress }: { trip: Trip; onPress: (trip: Trip) => void }) {
  const status = StatusConfig[trip.status];

  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress(trip)} activeOpacity={0.9}>
      <View style={styles.cardHeader}>
        <View style={styles.tripIdBadge}>
          <Text style={styles.tripIdText}>VIAJE #{trip.tripNumber}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: status.bgColor }]}>
          <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
        </View>
      </View>
      <View style={styles.routeContainer}>
        <View style={styles.routeDots}>
          <View style={[styles.dot, { backgroundColor: Colors.success }]} />
          <View style={styles.line} />
          <View style={[styles.dot, { backgroundColor: Colors.error }]} />
        </View>
        <View style={styles.routeTextContainer}>
          <View>
            <Text style={styles.routeCity}>
              {trip.origin.city}, {trip.origin.state}
            </Text>
            <Text style={styles.routeLabel}>Origen · {trip.origin.scheduledTime} hrs</Text>
          </View>
          <View style={styles.destinationBlock}>
            <Text style={styles.routeCity}>
              {trip.destination.city}, {trip.destination.state}
            </Text>
            <Text style={styles.routeLabel}>Destino · Est. {trip.destination.scheduledTime} hrs</Text>
          </View>
        </View>
      </View>
      <View style={styles.cardMeta}>
        <View style={styles.metaItem}>
          <Icon name="package-variant-closed" size={wp('4%')} color={Colors.gray} />
          <Text style={styles.metaText}>{trip.cargoType}</Text>
        </View>
        <View style={styles.metaItem}>
          <Icon name="truck" size={wp('4%')} color={Colors.gray} />
          <Text style={styles.metaText}>Tracto #{trip.vehicleId}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function TripsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const stats = useMemo(
    () => ({
      active: trips.filter((trip) => trip.status === 'active').length,
      today: trips.filter((trip) => new Date(trip.assignedAt).toDateString() === new Date().toDateString()).length,
      month: trips.filter((trip) => {
        const assigned = new Date(trip.assignedAt);
        const now = new Date();
        return assigned.getFullYear() === now.getFullYear() && assigned.getMonth() === now.getMonth();
      }).length
    }),
    [trips]
  );

  const loadTrips = useCallback(async () => {
    setError(null);

    try {
      const [nextTrips, nextUnreadCount] = await Promise.all([
        tripsService.listAssigned(),
        notificationsService.unreadCount().catch(() => 0)
      ]);
      setTrips(nextTrips);
      setUnreadCount(nextUnreadCount);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [loadTrips])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadTrips();
  }, [loadTrips]);

  const handleTripPress = useCallback(
    (trip: Trip) => {
      navigation.navigate('TripDetail', { trip });
    },
    [navigation]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerBrand}>
          <Image source={smtLogo} style={styles.headerLogo} resizeMode="contain" />
          <Text style={styles.headerTitle}>Mis Viajes</Text>
        </View>
        <TouchableOpacity style={styles.headerButton} onPress={() => navigation.navigate('MainTabs', { screen: 'Alertas' })}>
          <Icon name="bell-outline" size={wp('6%')} color={Colors.black} />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{Math.min(unreadCount, 99)}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
      <FlatList
        data={trips}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        ListHeaderComponent={
          <>
            <View style={styles.statsRow}>
              <StatBox number={stats.active} label="Activos" />
              <StatBox number={stats.today} label="Hoy" />
              <StatBox number={stats.month} label="Mes" />
            </View>
            <Text style={styles.sectionTitle}>Viajes Asignados</Text>
            {error && <Text style={styles.errorText}>{error}</Text>}
          </>
        }
        ListEmptyComponent={!loading ? <Text style={styles.emptyText}>No tienes viajes asignados.</Text> : null}
        renderItem={({ item }) => <TripCard trip={item} onPress={handleTripPress} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.grayLightest },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.grayLighter
  },
  headerBrand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  headerLogo: { width: wp('10%'), height: wp('10%') },
  headerTitle: { color: Colors.black, fontSize: Fonts.size.xl, fontWeight: Fonts.weight.bold },
  headerButton: {
    width: Spacing.touchTarget,
    height: Spacing.touchTarget,
    borderRadius: Spacing.radiusMd,
    backgroundColor: Colors.grayLightest,
    justifyContent: 'center',
    alignItems: 'center'
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: wp('5%'),
    height: wp('5%'),
    backgroundColor: Colors.error,
    borderRadius: wp('2.5%'),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.white
  },
  badgeText: { color: Colors.white, fontSize: wp('2.8%'), fontWeight: Fonts.weight.bold },
  listContent: { paddingBottom: Spacing.vlg },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: Spacing.radiusLg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2
  },
  statNumber: { color: Colors.primary, fontSize: Fonts.size.xxl, fontWeight: Fonts.weight.extrabold },
  statLabel: {
    color: Colors.gray,
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.semibold,
    marginTop: Spacing.vxs
  },
  sectionTitle: {
    color: Colors.black,
    fontSize: Fonts.size.lg,
    fontWeight: Fonts.weight.bold,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm
  },
  errorText: {
    color: Colors.error,
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.medium,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm
  },
  emptyText: {
    color: Colors.gray,
    fontSize: Fonts.size.md,
    textAlign: 'center',
    padding: Spacing.xl
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md
  },
  tripIdBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Spacing.radiusSm
  },
  tripIdText: { color: Colors.primary, fontSize: Fonts.size.xs, fontWeight: Fonts.weight.bold },
  statusBadge: { paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs, borderRadius: wp('3%') },
  statusText: { fontSize: wp('2.8%'), fontWeight: Fonts.weight.semibold },
  routeContainer: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  routeDots: { alignItems: 'center', gap: hp('0.5%') },
  dot: { width: wp('3%'), height: wp('3%'), borderRadius: wp('1.5%') },
  line: { width: 2, height: hp('3%'), backgroundColor: Colors.grayLighter },
  routeTextContainer: { flex: 1 },
  routeCity: {
    color: Colors.black,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.semibold,
    lineHeight: hp('2.8%')
  },
  routeLabel: { color: Colors.gray, fontSize: Fonts.size.xs, fontWeight: Fonts.weight.medium },
  destinationBlock: { marginTop: hp('1.5%') },
  cardMeta: {
    flexDirection: 'row',
    gap: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.grayLightest
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  metaText: { color: Colors.gray, fontSize: Fonts.size.xs, fontWeight: Fonts.weight.medium }
});

export default TripsScreen;

