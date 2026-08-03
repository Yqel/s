# Notificaciones Push En Segundo Plano

## Objetivo

Enviar recordatorios y alertas al operador aunque la app este cerrada:

- Nuevos viajes asignados.
- Cambios de estado relevantes.
- Evidencias pendientes.
- Alertas operativas o documentales.

## App Movil

1. Instalar `expo-notifications`.
2. Pedir permiso de notificaciones al iniciar sesion.
3. Obtener `ExpoPushToken`.
4. Enviar token al backend ligado al usuario operador y al dispositivo.
5. Escuchar taps de notificacion para abrir la pantalla correspondiente.
6. Limpiar o desactivar token al cerrar sesion.

## Backend Necesario

1. Crear tabla de tokens por usuario/dispositivo.
2. Endpoint movil:
   - `POST /operator-notifications/mobile/push-token`
   - `DELETE /operator-notifications/mobile/push-token/:token`
3. Servicio de envio con Expo Push API.
4. Disparadores:
   - al crear viaje asignado;
   - al crear alerta;
   - al vencer documentos;
   - al requerir evidencia;
   - antes de salida programada.
5. Registrar resultados de envio para evitar duplicados.

## Primer Incremento Recomendado

Implementar solo:

- permiso + registro de token en app;
- endpoint de alta/baja de token;
- push al crear una notificacion existente en `operator-notifications`.

Despues agregar recordatorios programados.
