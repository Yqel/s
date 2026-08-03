import { Platform } from 'react-native';

import { httpClient, unwrapApiData, type ApiEnvelope } from './httpClient';

export type PushTokenRegistration = {
  token: string;
  platform: typeof Platform.OS;
  deviceId?: string;
};

export const pushNotificationsService = {
  async registerToken(registration: PushTokenRegistration) {
    const { data } = await httpClient.post<ApiEnvelope<{ token?: string }>>('/operator-notifications/mobile/push-token', {
      token: registration.token,
      platform: registration.platform,
      device_id: registration.deviceId
    });

    return unwrapApiData(data);
  },

  async deleteToken(token: string) {
    const encodedToken = encodeURIComponent(token);
    const { data } = await httpClient.delete<ApiEnvelope<{ deleted?: boolean }>>(
      `/operator-notifications/mobile/push-token/${encodedToken}`
    );

    return unwrapApiData(data);
  }
};
