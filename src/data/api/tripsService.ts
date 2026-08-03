import { getStoredToken, httpClient } from './httpClient';
import { mapViajeToTrip } from './mappers';
import type { ApiListResponse, EvidenceType, ViajeFlete, ViajeFleteEventType, ViajeFleteMonitoring, ViajeFleteTimeline } from './realTypes';

type UploadFile = {
  uri: string;
  name: string;
  type: string;
};

function getItems<T>(payload: ApiListResponse<T> | T[]): T[] {
  if (Array.isArray(payload)) {
    return payload;
  }

  return payload.items || payload.data || [];
}

export const tripsService = {
  async listAssigned() {
    const { data } = await httpClient.get<ApiListResponse<ViajeFlete>>('/viajes-flete/mobile/mis-viajes', {
      params: { page: 1, limit: 100 }
    });

    return getItems(data).map(mapViajeToTrip);
  },

  async getById(id: number) {
    const { data } = await httpClient.get<ViajeFlete>(`/viajes-flete/mobile/mis-viajes/${id}`);
    return mapViajeToTrip(data);
  },

  async getTimeline(id: number) {
    const { data } = await httpClient.get<ViajeFleteTimeline>(`/viajes-flete/mobile/mis-viajes/${id}/timeline`);
    return data;
  },

  async getMonitoring(id: number) {
    const { data } = await httpClient.get<ViajeFleteMonitoring>(`/viajes-flete/mobile/mis-viajes/${id}/monitoring`);
    return data;
  },

  async syncMonitoring(id: number) {
    const { data } = await httpClient.post<{ monitoring?: ViajeFleteMonitoring } & ViajeFleteMonitoring>(
      `/viajes-flete/mobile/mis-viajes/${id}/monitoring/sync`
    );
    return data.monitoring || data;
  },

  async sendMobileLocation(
    id: number,
    location: { latitude: number; longitude: number; accuracy?: number | null; velocidad_kmh?: number | null }
  ) {
    const { data } = await httpClient.post<ViajeFleteMonitoring>(`/viajes-flete/mobile/mis-viajes/${id}/monitoring/locations`, {
      latitude: location.latitude,
      longitude: location.longitude,
      velocidad_kmh: location.velocidad_kmh ?? null,
      provider: 'mobile_device',
      external_unit_id: 'mobile_app',
      event_type: 'LOCATION',
      accuracy: location.accuracy ?? null
    });
    return data;
  },

  async registerEvent(id: number, eventType: ViajeFleteEventType, notes?: string, metadata?: Record<string, unknown>) {
    const { data } = await httpClient.post(`/viajes-flete/mobile/mis-viajes/${id}/eventos-operativos`, {
      event_type: eventType,
      notes,
      metadata
    });

    return data;
  },

  async uploadEvidence(id: number, evidenceType: EvidenceType, file: UploadFile, notes?: string) {
    const token = await getStoredToken();
    const formData = new FormData();

    formData.append('evidence_type', evidenceType);
    if (notes) {
      formData.append('notes', notes);
    }
    formData.append('evidencia', file as unknown as Blob);

    const response = await fetch(`${httpClient.defaults.baseURL}/viajes-flete/mobile/mis-viajes/${id}/evidencias`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: formData
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || 'No se pudo subir la evidencia.');
    }

    return response.json();
  },

  async uploadEvidenceScanPdf(id: number, evidenceType: EvidenceType, files: UploadFile[], notes?: string) {
    const token = await getStoredToken();
    const formData = new FormData();

    formData.append('evidence_type', evidenceType);
    if (notes) {
      formData.append('notes', notes);
    }
    files.forEach((file) => {
      formData.append('imagenes', file as unknown as Blob);
    });

    const response = await fetch(`${httpClient.defaults.baseURL}/viajes-flete/mobile/mis-viajes/${id}/evidencias/scan-pdf`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: formData
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || 'No se pudo crear el PDF de evidencia.');
    }

    return response.json();
  }
};
