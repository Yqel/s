import type { OperatorProfile } from '@/types';

import { httpClient, unwrapApiData, type ApiEnvelope } from './httpClient';
import { mapOperatorProfile } from './mappers';
import type { OperatorPersonalData } from './realTypes';

export const profileService = {
  async getByUserId(userId: number, fallback: OperatorProfile) {
    const { data } = await httpClient.get<ApiEnvelope<OperatorPersonalData>>(`/operator-personal-data/${userId}`);
    return mapOperatorProfile(unwrapApiData(data), fallback);
  },

  async updatePersonalData(personalDataId: string, payload: Partial<OperatorPersonalData>, fallback: OperatorProfile) {
    const { data } = await httpClient.put<ApiEnvelope<OperatorPersonalData>>(`/operator-personal-data/${personalDataId}`, payload);
    return mapOperatorProfile(unwrapApiData(data), fallback);
  }
};
