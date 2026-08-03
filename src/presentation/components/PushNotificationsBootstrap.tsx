import { useEffect, useRef } from 'react';

import {
  addNotificationResponseListener,
  getLastNotificationResponse,
  registerPushNotifications,
  unregisterPushNotifications
} from '@/core/notifications/pushNotifications';
import { openNotificationsFromPush } from '@/navigation/navigationRef';
import { useAuth } from '@/presentation/context/AuthContext';

export function PushNotificationsBootstrap() {
  const { isAuthenticated, isLoading } = useAuth();
  const registeredRef = useRef(false);

  useEffect(() => {
    const subscription = addNotificationResponseListener(() => {
      openNotificationsFromPush();
    });

    getLastNotificationResponse()
      .then((response) => {
        if (response) {
          openNotificationsFromPush();
        }
      })
      .catch(() => undefined);

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (isLoading) {
      return undefined;
    }

    let cancelled = false;

    if (isAuthenticated) {
      registerPushNotifications()
        .then((token) => {
          if (!cancelled && token) {
            registeredRef.current = true;
          }
        })
        .catch(() => undefined);

      return () => {
        cancelled = true;
      };
    }

    if (registeredRef.current) {
      unregisterPushNotifications().catch(() => undefined);
      registeredRef.current = false;
    }

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isLoading]);

  return null;
}

export default PushNotificationsBootstrap;
