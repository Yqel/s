import type { CFDI, Coordinate, Notification, OperatorProfile, Trip } from '@/types';

import type {
  CFDILogisticsRecord,
  OperatorNotification,
  OperatorPersonalData,
  ViajeFlete,
  ViajeFleteEstado
} from './realTypes';

const ACTIVE_STATES: ViajeFleteEstado[] = [
  'EN_ORIGEN',
  'EN_RAMPA_ORIGEN',
  'CARGANDO',
  'CARGADO',
  'EVIDENCIAS_CARGA_PENDIENTES',
  'EVIDENCIAS_CARGA_VALIDADAS',
  'CARTA_PORTE_GENERABLE',
  'DOCUMENTADO',
  'EN_RUTA',
  'EN_DESTINO_AFUERA',
  'EN_DESTINO_ACCESO',
  'EN_RAMPA_DESTINO',
  'DESCARGANDO',
  'INCIDENCIA'
];

function cleanText(value: unknown, fallback: string) {
  const text = String(value || '').trim();
  return text.length > 0 ? text : fallback;
}

function toNumber(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function parseJson(value: unknown): unknown {
  if (!value) {
    return null;
  }

  if (typeof value === 'object') {
    return value;
  }

  try {
    return JSON.parse(String(value));
  } catch {
    return null;
  }
}

function splitLocation(description: unknown) {
  const text = cleanText(description, 'Sin ubicación');
  const [city, ...rest] = text.split(',').map((part) => part.trim()).filter(Boolean);

  return {
    city: city || text,
    state: rest.join(', ') || '--'
  };
}

function extractPayload(record: CFDILogisticsRecord) {
  if (record.payload_json && typeof record.payload_json === 'object') {
    return record.payload_json as Record<string, unknown>;
  }

  return {};
}

function isValidCoordinate(coordinate: Coordinate | undefined): coordinate is Coordinate {
  return Boolean(
    coordinate &&
      Number.isFinite(coordinate.latitude) &&
      Number.isFinite(coordinate.longitude) &&
      !(coordinate.latitude === 0 && coordinate.longitude === 0)
  );
}

function mapAnyCoordinate(value: unknown): Coordinate | undefined {
  if (!value || typeof value !== 'object') {
    return undefined;
  }

  const record = value as Record<string, unknown>;
  const latitude = toNumber(record.latitude ?? record.lat ?? record.y);
  const longitude = toNumber(record.longitude ?? record.lng ?? record.lon ?? record.x);

  if (latitude === null || longitude === null) {
    return undefined;
  }

  const coordinate = { latitude, longitude };
  return isValidCoordinate(coordinate) ? coordinate : undefined;
}

function mapGeoJsonPath(value: unknown): Coordinate[] {
  const parsed = parseJson(value);
  const maybeCoordinates = (parsed as { coordinates?: unknown[] } | null)?.coordinates;
  const coordinates = Array.isArray(maybeCoordinates) ? maybeCoordinates : Array.isArray(value) ? value : [];

  return coordinates
    .map((coordinate) => {
      if (Array.isArray(coordinate)) {
        const longitude = toNumber(coordinate[0]);
        const latitude = toNumber(coordinate[1]);
        return latitude !== null && longitude !== null ? { latitude, longitude } : undefined;
      }

      return mapAnyCoordinate(coordinate);
    })
    .filter(isValidCoordinate);
}

function getNestedRecord(source: Record<string, unknown>, key: string) {
  const value = source[key];
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function getRouteSnapshot(viaje: ViajeFlete) {
  return (parseJson(viaje.ruta_operativa_json) || {}) as Record<string, unknown>;
}

function getRouteCoordinate(snapshot: Record<string, unknown>, key: 'origen' | 'destino'): Coordinate | undefined {
  const visualization = getNestedRecord(snapshot, 'visualization');
  const visualPoint = getNestedRecord(visualization, key);
  const routePoint = getNestedRecord(snapshot, key);

  return mapAnyCoordinate(visualPoint.coords) || mapAnyCoordinate(visualPoint) || mapAnyCoordinate(routePoint.coords) || mapAnyCoordinate(routePoint);
}

function getRoutePath(snapshot: Record<string, unknown>): Coordinate[] {
  const visualization = getNestedRecord(snapshot, 'visualization');
  const path = mapGeoJsonPath(visualization.route_geojson);

  if (path.length > 1) {
    return path;
  }

  return mapGeoJsonPath(snapshot.geometry);
}

export function mapTripStatus(estado: ViajeFleteEstado): Trip['status'] {
  if (estado === 'CANCELADO') {
    return 'cancelled';
  }

  if (estado === 'ENTREGADO' || estado === 'CERRADO') {
    return 'completed';
  }

  if (ACTIVE_STATES.includes(estado)) {
    return 'active';
  }

  return 'pending';
}

export function mapCoordinate(latitude?: number | string | null, longitude?: number | string | null): Coordinate | undefined {
  const lat = toNumber(latitude);
  const lng = toNumber(longitude);

  if (lat === null || lng === null) {
    return undefined;
  }

  const coordinate = { latitude: lat, longitude: lng };
  return isValidCoordinate(coordinate) ? coordinate : undefined;
}

export function mapViajeToTrip(viaje: ViajeFlete): Trip {
  const origin = splitLocation(viaje.origen_descripcion || viaje.origen_ubicacion_exacta);
  const destination = splitLocation(viaje.destino_descripcion || viaje.destino_ubicacion_exacta);
  const routeSnapshot = getRouteSnapshot(viaje);
  const routePath = getRoutePath(routeSnapshot);
  const routeOrigin = getRouteCoordinate(routeSnapshot, 'origen') || routePath[0];
  const routeDestination = getRouteCoordinate(routeSnapshot, 'destino') || routePath[routePath.length - 1];

  return {
    id: String(viaje.id),
    tripNumber: cleanText(viaje.folio_viaje, String(viaje.id)),
    origin: {
      ...origin,
      scheduledTime: '--',
      coordinates: mapCoordinate(viaje.origen_latitude, viaje.origen_longitude) || routeOrigin
    },
    destination: {
      ...destination,
      scheduledTime: '--',
      coordinates: mapCoordinate(viaje.destino_latitude, viaje.destino_longitude) || routeDestination
    },
    status: mapTripStatus(viaje.estado),
    cargoType: cleanText(viaje.producto || viaje.producto_sat_descripcion, 'Carga sin especificar'),
    vehicleId: cleanText(viaje.vehicle_economic_number || viaje.vehicle_placa_vm, 'Sin unidad'),
    assignedAt: cleanText(viaje.created_at || viaje.updated_at, new Date().toISOString()),
    operatorName: cleanText(viaje.operator_name, 'Operador asignado'),
    routePath,
    raw: viaje
  };
}

export function mapNotification(notification: OperatorNotification): Notification {
  const rawType = String(notification.type || '').toUpperCase();
  const type: Notification['type'] =
    rawType.includes('CFDI') || notification.logistics_record?.uuid
      ? 'cfdi'
      : rawType.includes('ALERT') || rawType.includes('VENC')
        ? 'alert'
        : notification.viaje_flete
          ? 'trip'
          : 'info';

  return {
    id: String(notification.id),
    title: cleanText(notification.title, 'Notificación'),
    description: cleanText(notification.message, 'Tienes una actualización pendiente.'),
    type,
    read: Boolean(notification.read_at),
    createdAt: cleanText(notification.created_at, new Date().toISOString()),
    raw: notification
  };
}

export function mapCFDI(record: CFDILogisticsRecord): CFDI {
  const payload = extractPayload(record);
  const receptor = payload.receptor as Record<string, unknown> | undefined;
  const comprobante = payload.comprobante as Record<string, unknown> | undefined;

  return {
    id: String(record.id),
    uuid: cleanText(record.uuid, record.folio ? `${record.serie || ''}${record.folio}` : String(record.id)),
    clientName: cleanText(record.receptor_nombre || record.customer_name || receptor?.nombre, 'Cliente sin nombre'),
    amount: toNumber(record.total || comprobante?.total) || 0,
    currency: cleanText(record.moneda || record.currency || comprobante?.moneda, 'MXN'),
    status: record.logistics_status === 'ENTREGADO' ? 'downloaded' : 'available',
    tripId: String(record.viaje_flete_id || record.draft_id || record.id),
    issuedAt: cleanText(record.created_at || record.updated_at || record.scheduled_departure_at, new Date().toISOString()),
    raw: record
  };
}

export function mapOperatorProfile(data: OperatorPersonalData | null | undefined, fallback: OperatorProfile): OperatorProfile {
  if (!data) {
    return fallback;
  }

  return {
    ...fallback,
    id: String(data.user_id || data.id || fallback.id),
    personalDataId: String(data.id || fallback.personalDataId || ''),
    fullName: cleanText(data.full_name || data.name, fallback.fullName),
    phone: cleanText(data.phone, fallback.phone),
    employeeId: cleanText(data.employee_id || data.id, fallback.employeeId),
    licenseNumber: cleanText(data.license_number, fallback.licenseNumber),
    licenseExpiry: cleanText(data.license_expiry, fallback.licenseExpiry),
    assignedVehicle: cleanText(data.assigned_vehicle, fallback.assignedVehicle || 'Sin unidad asignada'),
    rfc: cleanText(data.rfc, fallback.rfc || ''),
    curp: cleanText(data.curp, fallback.curp || ''),
    nss: cleanText(data.nss, fallback.nss || ''),
    birthDate: cleanText(data.birth_date, fallback.birthDate || ''),
    fullAddress: cleanText(data.full_address, fallback.fullAddress || '')
  };
}
