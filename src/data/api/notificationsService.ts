import { httpClient, unwrapApiData, type ApiEnvelope } from './httpClient';
import { mapNotification } from './mappers';
import type { ApiListResponse, OperatorNotification } from './realTypes';

function getItems<T>(payload: ApiListResponse<T> | T[]): T[] {
  if (Array.isArray(payload)) {
    return payload;
  }

  return payload.items || payload.data || [];
}

export const notificationsService = {
  async list() {
    const { data } = await httpClient.get<ApiEnvelope<ApiListResponse<OperatorNotification>>>('/operator-notifications/mobile', {
      params: { page: 1, limit: 100 }
    });

    return getItems(unwrapApiData(data)).map(mapNotification);
  },

  async unreadCount() {
    const { data } = await httpClient.get<ApiEnvelope<{ unread?: number }>>('/operator-notifications/mobile/unread-count');
    return Number(unwrapApiData(data).unread || 0);
  },

  async markAsRead(id: string) {
    const { data } = await httpClient.patch<ApiEnvelope<OperatorNotification>>(`/operator-notifications/mobile/${id}/read`);
    return mapNotification(unwrapApiData(data));
  }
};
