import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

import { cfdiService } from '@/data/api/cfdiService';
import { getApiErrorMessage } from '@/data/api/httpClient';
import { notificationsService } from '@/data/api/notificationsService';
import { Colors, Fonts, Spacing } from '@/core/theme';
import { useAuth } from '@/presentation/context/AuthContext';
import type { CFDI, RootStackParamList } from '@/types';

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0
  }).format(amount);
}

function CFDICard({ cfdi, onPress }: { cfdi: CFDI; onPress: (cfdi: CFDI) => void }) {
  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress(cfdi)} activeOpacity={0.9}>
      <View style={styles.iconContainer}>
        <Icon name="file-document-outline" size={wp('6%')} color={Colors.error} />
      </View>
      <View style={styles.infoContainer}>
        <Text style={styles.uuid}>{cfdi.uuid.substring(0, 14)}...</Text>
        <Text style={styles.clientName}>{cfdi.clientName}</Text>
      </View>
      <Text style={styles.amount}>{formatCurrency(cfdi.amount, cfdi.currency)}</Text>
    </TouchableOpacity>
  );
}

export function CFDIScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();
  const [cfdis, setCfdis] = useState<CFDI[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadCFDI = useCallback(async () => {
    if (!user?.id) {
      return;
    }

    setError(null);

    try {
      const [nextCfdis, nextUnreadCount] = await Promise.all([
        cfdiService.listByUser(user.id),
        notificationsService.unreadCount().catch(() => 0)
      ]);
      setCfdis(nextCfdis);
      setUnreadCount(nextUnreadCount);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      loadCFDI();
    }, [loadCFDI])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadCFDI();
  }, [loadCFDI]);

  const handlePress = useCallback(
    (cfdi: CFDI) => {
      navigation.navigate('CFDIDetail', { cfdi });
    },
    [navigation]
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>CFDI Asignados</Text>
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
        data={cfdis}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        ListHeaderComponent={
          <>
            <Text style={styles.sectionTitle}>Comprobantes Fiscales</Text>
            {error && <Text style={styles.errorText}>{error}</Text>}
          </>
        }
        ListEmptyComponent={!loading ? <Text style={styles.emptyText}>No hay CFDI asignados.</Text> : null}
        renderItem={({ item }) => <CFDICard cfdi={item} onPress={handlePress} />}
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Spacing.radiusLg,
    padding: Spacing.lg,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2
  },
  iconContainer: {
    width: wp('12%'),
    height: wp('12%'),
    backgroundColor: Colors.errorLight,
    borderRadius: Spacing.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md
  },
  infoContainer: { flex: 1 },
  uuid: {
    color: Colors.black,
    fontFamily: 'monospace',
    fontSize: Fonts.size.sm,
    fontWeight: Fonts.weight.semibold
  },
  clientName: {
    color: Colors.gray,
    fontSize: Fonts.size.xs,
    fontWeight: Fonts.weight.medium,
    marginTop: 2
  },
  amount: { color: Colors.success, fontSize: Fonts.size.md, fontWeight: Fonts.weight.bold }
});

export default CFDIScreen;

