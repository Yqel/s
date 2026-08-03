export type ApiUser = {
  id: number;
  fullName: string;
  email: string;
  role: string;
  status?: string;
};

export type AuthSession = {
  token: string;
  user: ApiUser;
};

export type ApiListResponse<T> = {
  items?: T[];
  data?: T[];
  pagination?: {
    page?: number;
    limit?: number;
    total?: number;
    pages?: number;
  };
};

export type ViajeFleteEstado =
  | 'BORRADOR'
  | 'COTIZADO'
  | 'APROBADO'
  | 'ASIGNADO'
  | 'EN_ORIGEN'
  | 'EN_RAMPA_ORIGEN'
  | 'CARGANDO'
  | 'CARGADO'
  | 'EVIDENCIAS_CARGA_PENDIENTES'
  | 'EVIDENCIAS_CARGA_VALIDADAS'
  | 'CARTA_PORTE_GENERABLE'
  | 'DOCUMENTADO'
  | 'EN_RUTA'
  | 'EN_DESTINO_AFUERA'
  | 'EN_DESTINO_ACCESO'
  | 'EN_RAMPA_DESTINO'
  | 'DESCARGANDO'
  | 'ENTREGADO'
  | 'CERRADO'
  | 'CANCELADO'
  | 'INCIDENCIA';

export type ViajeFleteEventType =
  | 'LLEGADA_ORIGEN'
  | 'EN_RAMPA_ORIGEN'
  | 'INICIO_CARGA'
  | 'CARGA_COMPLETADA'
  | 'DESTINO_AFUERA'
  | 'DESTINO_ACCESO'
  | 'DESTINO_RAMPA'
  | 'INICIO_DESCARGA'
  | 'DESCARGA_COMPLETADA'
  | 'CONFIRMACION_ORIGEN'
  | 'CONFIRMACION_DESTINO'
  | 'INICIO_RUTA'
  | 'TRAFICO'
  | 'PARADA_BANO'
  | 'PARADA_ALIMENTOS'
  | 'PARADA_DESCANSO'
  | 'FALLA_MECANICA'
  | 'REINICIO_RUTA';

export type EvidenceType =
  | 'ODOMETRO_INICIAL'
  | 'DOCUMENTOS_CARGA'
  | 'SELLOS_CAJA'
  | 'TICKET_CASETA'
  | 'DOCUMENTOS_DESCARGA'
  | 'OTRA';

export type Coordinate = {
  latitude: number;
  longitude: number;
};

export type ViajeFlete = {
  id: number;
  folio_viaje?: string | null;
  estado: ViajeFleteEstado;
  origen_descripcion?: string | null;
  destino_descripcion?: string | null;
  origen_ubicacion_exacta?: string | null;
  destino_ubicacion_exacta?: string | null;
  origen_latitude?: number | string | null;
  origen_longitude?: number | string | null;
  destino_latitude?: number | string | null;
  destino_longitude?: number | string | null;
  producto?: string | null;
  producto_sat_descripcion?: string | null;
  vehicle_economic_number?: string | null;
  vehicle_placa_vm?: string | null;
  operator_name?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  ruta_operativa_json?: unknown;
};

export type ViajeFleteTimelineEvent = {
  id: number;
  event_type: string;
  estado_anterior?: string | null;
  estado_nuevo?: string | null;
  notes?: string | null;
  metadata_json?: unknown;
  created_at?: string | null;
};

export type ViajeFleteEvidence = {
  id: number;
  viaje_flete_id?: number;
  evidence_type?: EvidenceType | string | null;
  original_name?: string | null;
  file_name?: string | null;
  file_url?: string | null;
  status?: 'uploaded' | 'validated' | 'rejected' | string | null;
  rejection_reason?: string | null;
  notes?: string | null;
  created_at?: string | null;
  validated_at?: string | null;
};

export type ViajeFleteTimeline = {
  eventos?: ViajeFleteTimelineEvent[];
  timers?: unknown[];
  alertas?: unknown[];
  evidencias?: ViajeFleteEvidence[];
  ubicacion_actual?: (Coordinate & { speed?: number; heading?: number; created_at?: string }) | null;
};

export type ViajeFleteGpsPosition = Coordinate & {
  id?: number;
  viaje_flete_id?: number;
  provider?: string | null;
  external_unit_id?: string | null;
  event_type?: string | null;
  kilometro_actual?: number | null;
  odometro?: number | null;
  velocidad_kmh?: number | null;
  eta_minutes?: number | null;
  eta_at?: string | null;
  telemetry?: {
    fuel_level_percent?: number | null;
    fuel_liters?: number | null;
    odometro?: number | null;
    cameras?: string[];
  } | null;
  received_at?: string | null;
};

export type ViajeFleteMonitoring = {
  viaje_id: number;
  provider?: string;
  configured?: boolean;
  skyguardian_enabled?: boolean;
  temporary_mode?: boolean;
  linked_unit?: {
    vehicle_basic_info_id?: number | null;
    economic_number?: string | null;
    placa_vm?: string | null;
    skyguardian_unit_id?: string | null;
    skyguardian_uid?: string | null;
  };
  status?: 'active' | 'without_positions' | string;
  latest?: ViajeFleteGpsPosition | null;
  history?: ViajeFleteGpsPosition[];
};

export type OperatorNotification = {
  id: number;
  type?: string | null;
  title?: string | null;
  message?: string | null;
  read_at?: string | null;
  created_at?: string | null;
  viaje_flete?: {
    id?: number;
    folio_viaje?: string | null;
    estado?: string | null;
  } | null;
  logistics_record?: {
    id?: number | null;
    uuid?: string | null;
    logistics_status?: string | null;
  } | null;
};

export type CFDILogisticsRecord = {
  id: number;
  uuid?: string | null;
  serie?: string | null;
  folio?: string | null;
  logistics_status?: string | null;
  scheduled_departure_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  receptor_nombre?: string | null;
  customer_name?: string | null;
  total?: number | string | null;
  moneda?: string | null;
  currency?: string | null;
  viaje_flete_id?: number | null;
  draft_id?: number | null;
  payload_json?: unknown;
};

export type OperatorPersonalData = {
  id?: number;
  user_id?: number;
  rfc?: string | null;
  curp?: string | null;
  nss?: string | null;
  birth_date?: string | null;
  full_address?: string | null;
  full_name?: string | null;
  name?: string | null;
  phone?: string | null;
  employee_id?: string | null;
  license_number?: string | null;
  license_expiry?: string | null;
  assigned_vehicle?: string | null;
};
