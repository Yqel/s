export const IncidentTypes = [
  'Retraso en ruta',
  'Accidente',
  'Falla mecánica',
  'Cambio de destino',
  'Rechazo de entrega',
  'Falta de documentación',
  'Otro'
] as const;

export type IncidentType = (typeof IncidentTypes)[number];
