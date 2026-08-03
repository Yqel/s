export type { CFDI, LocationInfo, Notification, OperatorProfile, Trip } from '@/types';

export type Incident = {
  id: string;
  tripId: string;
  type: string;
  description: string;
  createdAt: string;
};

export type Evidence = {
  id: string;
  tripId: string;
  uri: string;
  kind: 'photo' | 'document' | 'signature';
  createdAt: string;
};
