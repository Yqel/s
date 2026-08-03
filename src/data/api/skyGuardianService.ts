import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

export interface SkyGuardianConfig {
  baseUrl: string;
  apiKey: string;
  clientId: string;
}

export interface VehicleLocation {
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  timestamp: string;
  ignition: boolean;
  odometer: number;
}

export interface VehicleStatus {
  unitId: string;
  isOnline: boolean;
  lastSeen: string;
  batteryLevel?: number;
  fuelLevel?: number;
  engineTemp?: number;
}

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  retry?: number;
};

class SkyGuardianService {
  private readonly client: AxiosInstance;

  constructor(config: SkyGuardianConfig) {
    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: 15000,
      headers: {
        'X-API-Key': config.apiKey,
        'X-Client-Id': config.clientId,
        'Content-Type': 'application/json'
      }
    });

    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const requestConfig = error.config as RetryableRequestConfig | undefined;

        if (!requestConfig) {
          return Promise.reject(error);
        }

        requestConfig.retry = requestConfig.retry ?? 3;
        requestConfig.retry -= 1;

        if (requestConfig.retry > 0) {
          await new Promise((resolve) => {
            setTimeout(resolve, 1000);
          });
          return this.client(requestConfig);
        }

        return Promise.reject(error);
      }
    );
  }

  async getCurrentLocation(unitId: string): Promise<VehicleLocation> {
    const response = await this.client.get<VehicleLocation>(`/units/${unitId}/location`);
    return response.data;
  }

  async getRouteHistory(unitId: string, startDate: string, endDate: string): Promise<VehicleLocation[]> {
    const response = await this.client.get<VehicleLocation[]>(`/units/${unitId}/history`, {
      params: { startDate, endDate }
    });
    return response.data;
  }

  async getVehicleStatus(unitId: string): Promise<VehicleStatus> {
    const response = await this.client.get<VehicleStatus>(`/units/${unitId}/status`);
    return response.data;
  }

  subscribeToLocationUpdates(
    unitId: string,
    onUpdate: (location: VehicleLocation) => void,
    onError?: (error: unknown) => void
  ): () => void {
    const intervalId = setInterval(async () => {
      try {
        const location = await this.getCurrentLocation(unitId);
        onUpdate(location);
      } catch (error) {
        onError?.(error);
      }
    }, 10000);

    return () => clearInterval(intervalId);
  }

  async sendCommand(unitId: string, command: 'LOCK' | 'UNLOCK' | 'HORN' | 'LOCATION'): Promise<unknown> {
    const response = await this.client.post(`/units/${unitId}/command`, {
      command,
      timestamp: new Date().toISOString()
    });
    return response.data;
  }
}

let instance: SkyGuardianService | null = null;

export const initializeSkyGuardian = (config: SkyGuardianConfig) => {
  instance = new SkyGuardianService(config);
};

export const getSkyGuardianService = (): SkyGuardianService => {
  if (!instance) {
    throw new Error('SkyGuardianService no inicializado');
  }

  return instance;
};
