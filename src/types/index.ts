import type { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
};

export type MainTabParamList = {
  Viajes: undefined;
  CFDI: undefined;
  Alertas: undefined;
  Perfil: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  TripDetail: { trip: Trip };
  LiveTracking: { trip: Trip };
  CFDIDetail: { cfdi: CFDI };
  IncidentReport: { tripId: string };
  EvidenceUpload: { tripId: string };
  ProfileEdit: undefined;
  Security: undefined;
};

export interface Trip {
  id: string;
  tripNumber: string;
  origin: LocationInfo;
  destination: LocationInfo;
  status: 'active' | 'pending' | 'completed' | 'cancelled';
  cargoType: string;
  vehicleId: string;
  assignedAt: string;
  operatorName?: string;
  routePath?: Coordinate[];
  raw?: unknown;
}

export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface LocationInfo {
  city: string;
  state: string;
  scheduledTime: string;
  actualTime?: string;
  coordinates?: Coordinate;
}

export interface CFDI {
  id: string;
  uuid: string;
  clientName: string;
  amount: number;
  currency: string;
  status: 'available' | 'downloaded' | 'expired';
  tripId: string;
  issuedAt: string;
  raw?: unknown;
}

export interface Notification {
  id: string;
  title: string;
  description: string;
  type: 'trip' | 'alert' | 'info' | 'cfdi';
  read: boolean;
  createdAt: string;
  raw?: unknown;
}

export interface OperatorProfile {
  id: string;
  personalDataId?: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  employeeId: string;
  avatar?: string;
  licenseNumber: string;
  licenseExpiry: string;
  assignedVehicle?: string;
  rfc?: string;
  curp?: string;
  nss?: string;
  birthDate?: string;
  fullAddress?: string;
}
