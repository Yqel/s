# Plan Backend - Notificaciones Push

## Objetivo

Integrar notificaciones push reales para operadores de la app movil SMT Logistics, usando Expo Push Notifications como canal de envio.

La app movil ya puede:

- pedir permisos de notificaciones;
- obtener el `ExpoPushToken`;
- registrar el token en backend;
- eliminar el token al cerrar sesion;
- abrir la pestana de Alertas al tocar una notificacion.

El backend debe completar el flujo guardando tokens, enviando pushes y disparandolas desde eventos reales del sistema.

## Alcance Del Primer Incremento

Implementar solo lo necesario para que una notificacion existente del modulo `operator-notifications` tambien llegue como push al dispositivo del operador.

Incluye:

- tabla/modelo para tokens push;
- endpoints moviles para alta y baja de token;
- servicio de envio con Expo Push API;
- integracion con la creacion de notificaciones existentes;
- logs basicos de envio;
- manejo de tokens invalidos.

No incluye todavia:

- recordatorios programados;
- reglas avanzadas por horario;
- panel web para configurar preferencias;
- segmentacion compleja por tipo de alerta.

## Endpoints Necesarios

### Registrar Token

`POST /operator-notifications/mobile/push-token`

Headers:

```http
Authorization: Bearer <jwt>
Content-Type: application/json
```

Body:

```json
{
  "token": "ExponentPushToken[...]",
  "platform": "android",
  "device_id": "android-123456"
}
```

Validaciones:

- usuario autenticado;
- usuario debe ser operador o tener acceso movil;
- `token` requerido;
- `platform` permitido: `ios`, `android`;
- `device_id` opcional pero recomendado;
- si ya existe el mismo token, actualizar `last_seen_at`, `is_active`, `user_id`, `platform`.

Respuesta sugerida:

```json
{
  "ok": true,
  "data": {
    "token": "ExponentPushToken[...]",
    "registered": true
  }
}
```

### Eliminar Token

`DELETE /operator-notifications/mobile/push-token/:token`

Headers:

```http
Authorization: Bearer <jwt>
```

Comportamiento:

- buscar token ligado al usuario autenticado;
- marcarlo como inactivo o eliminarlo;
- preferible marcarlo inactivo para conservar historial.

Respuesta sugerida:

```json
{
  "ok": true,
  "data": {
    "deleted": true
  }
}
```

## Modelo De Datos

Tabla sugerida: `operator_push_tokens`

Campos:

```sql
id UUID PRIMARY KEY
user_id UUID NOT NULL
operator_id UUID NULL
token TEXT NOT NULL UNIQUE
platform VARCHAR(20) NOT NULL
device_id VARCHAR(120) NULL
is_active BOOLEAN NOT NULL DEFAULT true
last_seen_at TIMESTAMP NOT NULL DEFAULT now()
created_at TIMESTAMP NOT NULL DEFAULT now()
updated_at TIMESTAMP NOT NULL DEFAULT now()
deleted_at TIMESTAMP NULL
```

Indices recomendados:

```sql
CREATE UNIQUE INDEX operator_push_tokens_token_unique
ON operator_push_tokens(token);

CREATE INDEX operator_push_tokens_user_active_idx
ON operator_push_tokens(user_id, is_active);

CREATE INDEX operator_push_tokens_operator_active_idx
ON operator_push_tokens(operator_id, is_active);
```

Notas:

- `user_id` debe apuntar al usuario autenticado.
- `operator_id` puede apuntar al perfil operativo si existe separacion entre usuario y operador.
- Un operador puede tener varios tokens porque puede iniciar sesion en mas de un dispositivo.
- Un token debe pertenecer a un solo usuario activo a la vez.

## Servicio De Envio

Crear un servicio interno, por ejemplo:

`services/expoPush.service.js`

Responsabilidades:

- recibir usuario/operador destino;
- buscar tokens activos;
- construir mensajes Expo;
- mandar lotes usando Expo Push API;
- guardar resultados;
- desactivar tokens invalidos.

Dependencia sugerida:

```bash
npm install expo-server-sdk
```

Ejemplo conceptual:

```js
const { Expo } = require('expo-server-sdk');

const expo = new Expo();

async function sendPushToOperator(operatorId, notification) {
  const tokens = await pushTokenRepository.findActiveByOperator(operatorId);

  const messages = tokens
    .filter((item) => Expo.isExpoPushToken(item.token))
    .map((item) => ({
      to: item.token,
      sound: 'default',
      title: notification.title,
      body: notification.message,
      data: {
        notificationId: notification.id,
        type: notification.type,
        tripId: notification.viaje_flete_id || null,
        cfdiId: notification.logistics_record_id || null
      },
      channelId: 'operator-alerts',
      priority: 'high'
    }));

  const chunks = expo.chunkPushNotifications(messages);

  for (const chunk of chunks) {
    const tickets = await expo.sendPushNotificationsAsync(chunk);
    await pushLogRepository.saveTickets(notification.id, tickets);
  }
}
```

## Logs De Envio

Tabla sugerida: `operator_push_logs`

Campos:

```sql
id UUID PRIMARY KEY
notification_id UUID NULL
push_token_id UUID NULL
expo_ticket_id TEXT NULL
expo_receipt_id TEXT NULL
status VARCHAR(40) NOT NULL
error_code VARCHAR(80) NULL
error_message TEXT NULL
payload JSONB NULL
created_at TIMESTAMP NOT NULL DEFAULT now()
updated_at TIMESTAMP NOT NULL DEFAULT now()
```

Uso:

- auditar envios;
- diagnosticar fallas;
- evitar duplicados;
- desactivar tokens invalidos cuando Expo responda `DeviceNotRegistered`.

## Integracion Con `operator-notifications`

Cuando el backend cree una notificacion para un operador:

1. Guardar la notificacion en `operator_notifications`.
2. Resolver operador/usuario destinatario.
3. Buscar tokens activos.
4. Enviar push.
5. Guardar ticket/log.
6. No fallar la creacion de la notificacion si falla el push.

Regla importante:

El push debe ser un efecto secundario. Si Expo falla, la notificacion interna debe seguir existiendo para verse en la pantalla **Alertas**.

## Payload Recomendado

Para poder navegar a pantallas especificas desde la app:

```json
{
  "notificationId": "uuid",
  "type": "trip",
  "tripId": "123",
  "cfdiId": null,
  "incidentId": null,
  "action": "OPEN_NOTIFICATION"
}
```

Tipos sugeridos:

- `trip`: abrir detalle de viaje.
- `cfdi`: abrir detalle CFDI.
- `alert`: abrir Alertas.
- `info`: abrir Alertas.

Primer incremento movil ya abre **Alertas** con cualquier push. Despues se puede mejorar para leer `type`, `tripId` y `cfdiId`.

## Disparadores Iniciales

Prioridad recomendada:

1. Nueva notificacion creada en `operator-notifications`.
2. Nuevo viaje asignado.
3. Cambio relevante de estado de viaje.
4. Evidencia pendiente.
5. Alerta documental.
6. Recordatorio antes de salida programada.

## Recordatorios Programados

Para una segunda fase:

- crear jobs programados;
- consultar viajes proximos;
- evitar enviar duplicados;
- marcar recordatorio como enviado;
- enviar push aunque la app este cerrada.

Tabla sugerida: `operator_notification_schedules`

Campos:

```sql
id UUID PRIMARY KEY
operator_id UUID NOT NULL
trip_id UUID NULL
notification_type VARCHAR(80) NOT NULL
scheduled_at TIMESTAMP NOT NULL
sent_at TIMESTAMP NULL
status VARCHAR(40) NOT NULL DEFAULT 'pending'
dedupe_key VARCHAR(180) UNIQUE
created_at TIMESTAMP NOT NULL DEFAULT now()
updated_at TIMESTAMP NOT NULL DEFAULT now()
```

## Seguridad

- No aceptar tokens sin usuario autenticado.
- No permitir borrar tokens de otro usuario.
- No incluir informacion sensible en el payload push.
- El texto visible del push debe ser breve.
- La app debe consultar el detalle real al abrir, no confiar en el payload.

## Manejo De Errores

Casos esperados:

- token invalido: no enviar y marcar token como inactivo;
- `DeviceNotRegistered`: desactivar token;
- error temporal de Expo: guardar log y permitir reintento;
- operador sin tokens activos: no fallar, solo registrar estado `no_tokens`;
- backend sin configuracion de Expo: registrar warning y continuar.

## Variables De Entorno

Si se usa `expo-server-sdk`, normalmente no se requiere llave para enviar a Expo Push API con tokens Expo.

Si mas adelante se usa FCM/APNs directo, se requeriran credenciales especificas por plataforma.

Variables opcionales:

```env
PUSH_NOTIFICATIONS_ENABLED=true
PUSH_PROVIDER=expo
PUSH_DEFAULT_CHANNEL=operator-alerts
```

## Pruebas Recomendadas

### Unitarias

- registrar token nuevo;
- actualizar token existente;
- eliminar/desactivar token;
- construir payload correcto;
- ignorar token invalido;
- desactivar token con `DeviceNotRegistered`.

### Integracion

- login movil registra token;
- logout movil elimina token;
- crear notificacion interna dispara push;
- fallo de Expo no rompe creacion de notificacion;
- operador con varios dispositivos recibe push en todos.

### Manuales

1. Iniciar sesion en app.
2. Aceptar permiso de notificaciones.
3. Confirmar token guardado en backend.
4. Crear una notificacion para ese operador.
5. Confirmar llegada de push.
6. Tocar push y verificar que abre **Alertas**.
7. Cerrar sesion y confirmar token inactivo.

## Orden De Implementacion

1. Crear migracion/modelo `operator_push_tokens`.
2. Crear repositorio/servicio de tokens.
3. Crear endpoints `POST` y `DELETE`.
4. Probar registro desde app movil.
5. Instalar/configurar `expo-server-sdk`.
6. Crear servicio de envio.
7. Integrar envio al crear notificaciones existentes.
8. Crear logs de envio.
9. Manejar tokens invalidos.
10. Agregar payload enriquecido para navegacion especifica.
11. Implementar recordatorios programados.

## Criterio De Terminado Del Primer Incremento

Se considera listo cuando:

- el token queda registrado al iniciar sesion;
- el token se desactiva al cerrar sesion;
- una notificacion creada en backend llega como push al celular;
- tocar la push abre la app en Alertas;
- si Expo falla, la notificacion interna sigue creada;
- hay logs suficientes para diagnosticar envios fallidos.
