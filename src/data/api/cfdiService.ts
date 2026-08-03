import { httpClient, unwrapApiData, type ApiEnvelope } from './httpClient';
import { mapCFDI } from './mappers';
import type { ApiListResponse, CFDILogisticsRecord } from './realTypes';

function getItems<T>(payload: ApiListResponse<T> | T[]): T[] {
  if (Array.isArray(payload)) {
    return payload;
  }

  return payload.items || payload.data || [];
}

export const cfdiService = {
  async listByUser(userId: number) {
    const { data } = await httpClient.get<ApiEnvelope<ApiListResponse<CFDILogisticsRecord>>>(`/cfdi-logistics/user/${userId}`, {
      params: { page: 1, limit: 100 }
    });

    return getItems(unwrapApiData(data)).map(mapCFDI);
  }
};
