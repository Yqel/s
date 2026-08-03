import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { pushNotificationsService } from '@/data/api/pushNotificationsService';

const PUSH_TOKEN_KEY = 'smt.push.token';
const DEVICE_ID_KEY = 'smt.push.device.id';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true
  })
});

function getProjectId() {
  return Constants.easConfig?.projectId || Constants.expoConfig?.extra?.eas?.projectId;
}

function isAndroidExpoGo() {
  return Platform.OS === 'android' && Constants.appOwnership === 'expo';
}

async function getDeviceId() {
  const storedDeviceId = await SecureStore.getItemAsync(DEVICE_ID_KEY);

  if (storedDeviceId) {
    return storedDeviceId;
  }

  const nextDeviceId = `${Platform.OS}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  await SecureStore.setItemAsync(DEVICE_ID_KEY, nextDeviceId);
  return nextDeviceId;
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync('operator-alerts', {
    name: 'Alertas del operador',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#1E88E5'
  });
}

export async function registerPushNotifications() {
  if (isAndroidExpoGo()) {
    console.info('Push notifications are skipped in Expo Go on Android. Use a development build to test remote push notifications.');
    return null;
  }

  await ensureAndroidChannel();

  const currentPermissions = await Notifications.getPermissionsAsync();
  let finalStatus = currentPermissions.status;

  if (currentPermissions.status !== 'granted') {
    const requestedPermissions = await Notifications.requestPermissionsAsync();
    finalStatus = requestedPermissions.status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  const projectId = getProjectId();
  const tokenResult = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  const token = tokenResult.data;
  const deviceId = await getDeviceId();

  await SecureStore.setItemAsync(PUSH_TOKEN_KEY, token);
  await pushNotificationsService.registerToken({
    token,
    platform: Platform.OS,
    deviceId
  });

  return token;
}

export async function unregisterPushNotifications() {
  const token = await SecureStore.getItemAsync(PUSH_TOKEN_KEY);

  if (!token) {
    return;
  }

  try {
    await pushNotificationsService.deleteToken(token);
  } finally {
    await SecureStore.deleteItemAsync(PUSH_TOKEN_KEY);
  }
}

export function addNotificationResponseListener(listener: Parameters<typeof Notifications.addNotificationResponseReceivedListener>[0]) {
  return Notifications.addNotificationResponseReceivedListener(listener);
}

export async function getLastNotificationResponse() {
  return Notifications.getLastNotificationResponseAsync();
}
