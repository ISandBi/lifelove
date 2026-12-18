# Datos y APIs

## Modelo de datos

Definición completa: [esquema_borrador.sql](../persistence/postgresql/esquema_borrador.sql).

```mermaid
erDiagram
  users ||--o| couple_members : es
  couples ||--o{ couple_members : tiene
  couples ||--o{ invitations : emite
  couples ||--o{ worlds : posee
  worlds ||--o{ world_objects : contiene
  worlds ||--o{ sessions : hospeda
  sessions ||--o{ session_events : audita
  couples ||--o{ photos : guarda
  couples ||--o{ memories : recuerda
  couples ||--o{ goals : persigue
  couples ||--o{ activity_log : registra
```

`seasonal_events` es catálogo global: la temporada cambia contenido visible y nunca borra objetos.

Decisiones:

- **Aislamiento en dos capas**: la API autoriza por pareja y PostgreSQL además filtra por fila (RLS). La API debe conectarse con un rol sin `SUPERUSER` ni `BYPASSRLS` y fijar `app.couple_id` con `SET LOCAL` en cada transacción.
- **Concurrencia optimista** con columna `version`.
- **Redis** solo para presencia, tokens efímeros y bloqueos. Si se vacía, no se pierde progreso.
- **Fotos** en almacenamiento privado; la base guarda la clave y se entrega con URL firmada de vida corta.
- **Borrado de cuenta**: pendiente decidir qué pasa con los recuerdos compartidos cuando solo uno se va.
- Las tablas `users`, `couples`, `couple_members` e `invitations` no tienen RLS en este borrador porque se usan antes de conocer la pareja; se protegen en la API y se revisan en la Fase 4.

## API (v1)

Errores en formato Problem Details. Los `POST` que crean recursos aceptan `Idempotency-Key`.

| Método y ruta | Uso |
|---|---|
| `POST /v1/auth/register`, `/login`, `/refresh`, `/logout` | identidad |
| `DELETE /v1/me` | eliminar cuenta y datos |
| `POST /v1/couples`, `POST /v1/couples/invitations` | crear pareja e invitar |
| `POST /v1/invitations/{token}/accept` | aceptar |
| `GET /v1/worlds`, `GET /v1/worlds/{id}` | mundos propios |
| `POST /v1/worlds/{id}/sessions` | pedir sesión |
| `POST /v1/sessions/{id}/join`, `/leave` | entrar y salir |
| `GET /v1/sessions/{id}` | estado |
| `POST /v1/photos` → URL de subida | fotos |
| `GET/POST /v1/memories`, `/v1/goals` | recuerdos y objetivos |
| `WS /v1/live` | estado de sesión, avisos y señalización de voz |

Internas (solo red privada, con identidad de worker):

| Ruta | Uso |
|---|---|
| `POST /internal/sessions/{id}/ready` | worker listo |
| `POST /internal/sessions/{id}/tickets/redeem` | validar ticket de entrada |
| `PUT /internal/worlds/{id}/state` | guardar con `If-Match` (versión) |

Un recurso de otra pareja responde `404`, no `403`, para no revelar que existe.
