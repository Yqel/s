import { createNavigationContainerRef } from '@react-navigation/native';

import type { RootStackParamList } from '@/types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function openNotificationsFromPush() {
  if (!navigationRef.isReady()) {
    return;
  }

  navigationRef.navigate('MainTabs', { screen: 'Alertas' });
}
