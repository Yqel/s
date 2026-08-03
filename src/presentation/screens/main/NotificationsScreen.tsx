import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

import { getApiErrorMessage } from '@/data/api/httpClient';
import { notificationsService } from '@/data/api/notificationsService';
import { Colors, Fonts, Spacing } from '@/core/theme';
import type { Notification } from '@/types';

type IconName = keyof typeof Icon.glyphMap;

const TypeConfig: Record<Notification['type'], { icon: IconName; bgColor: string }> = {
  trip: { icon: 'truck-delivery', bgColor: Colors.infoLight },
  alert: { icon: 'alert-circle', bgColor: Colors.errorLight },
  info: { icon: 'check-circle', bgColor: Colors.successLight },
  cfdi: { icon: 'file-document', bgColor: Colors.infoLight }
};

function formatRelativeTime(date: string) {
  const elapsedMs = Date.now() - new Date(date).getTime();
  const minutes = Math.max(1, Math.floor(elapsedMs / 60000));

  if (minutes < 60) {
    return `Hace ${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `Hace ${hours} h`;
  }

  return new Date(date).toLocaleDateString('es-MX');
}

function NotificationItem({
  notification,
  onPress
}: {
  notification: Notification;
  onPress: (notification: Notification) => void;
}) {
  const config = TypeConfig[notification.type];

  return (
    <TouchableOpacity style={styles.item} onPress={() => onPress(notification)} activeOpacity={0.9}>
      <View style={[styles.iconContainer, { backgroundColor: config.bgColor }]}>
        <Icon name={config.icon} size={wp('5.5%')} color={Colors.black} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{notification.title}</Text>
        <Text style={styles.description}>{notification.description}</Text>
        <Text style={styles.time}>{formatRelativeTime(notification.createdAt)}</Text>
      </View>
      {!notification.read && <View style={styles.unreadDot} />}
    </TouchableOpacity>
  );
}

export function NotificationsScreen() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setError(null);

    try {
      setNotifications(await notificationsService.list());
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  const handlePress = useCallback(async (notification: Notification) => {
    if (notification.read) {
      return;
    }

    setNotifications((currentNotifications) =>
      currentNotifications.map((item) => (item.id === notification.id ? { ...item, read: true } : item))
    );

    try {
      await notificationsService.markAsRead(notification.id);
    } catch {
      setNotifications((currentNotifications) =>
        currentNotifications.map((item) => (item.id === notification.id ? { ...item, read: false } : item))
      );
    }
  }, []);

  const markAllRead = useCallback(async () => {
    const unread = notifications.filter((notification) => !notification.read);
    setNotifications((currentNotifications) => currentNotifications.map((item) => ({ ...item, read: true })));
    await Promise.all(unread.map((notification) => notificationsService.markAsRead(notification.id).catch(() => undefined)));
  }, [notifications]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = notifications.filter((notification) => !notification.read).length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notificaciones</Text>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={markAllRead}>
            <Text style={styles.markAllText}>Marcar todo</Text>
          </TouchableOpacity>
        )}
      </View>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        ListHeaderComponent={error ? <Text style={styles.errorText}>{error}</Text> : null}
        ListEmptyComponent={!loading ? <Text style={styles.emptyText}>No tienes notificaciones.</Text> : null}
        renderItem={({ item }) => <NotificationItem notification={item} onPress={handlePress} />}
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
  markAllText: { color: Colors.primary, fontSize: Fonts.size.sm, fontWeight: Fonts.weight.semibold },
  listContent: { paddingVertical: Spacing.md },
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
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.white,
    padding: Spacing.lg,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    borderRadius: Spacing.radiusLg,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1
  },
  iconContainer: {
    width: wp('10%'),
    height: wp('10%'),
    borderRadius: Spacing.radiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md
  },
  content: { flex: 1 },
  title: {
    color: Colors.black,
    fontSize: Fonts.size.md,
    fontWeight: Fonts.weight.semibold,
    lineHeight: hp('2.5%')
  },
  description: {
    color: Colors.gray,
    fontSize: Fonts.size.sm,
    lineHeight: hp('2.2%'),
    marginTop: 2
  },
  time: {
    color: Colors.grayLight,
    fontSize: wp('2.8%'),
    fontWeight: Fonts.weight.medium,
    marginTop: Spacing.xs
  },
  unreadDot: {
    width: wp('2.5%'),
    height: wp('2.5%'),
    borderRadius: wp('1.25%'),
    backgroundColor: Colors.primary,
    marginLeft: Spacing.sm,
    marginTop: Spacing.md
  }
});

export default NotificationsScreen;

