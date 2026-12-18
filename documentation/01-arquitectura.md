# Arquitectura y diagramas

GitHub dibuja estos diagramas Mermaid al abrir el archivo.

## Componentes

```mermaid
flowchart LR
  subgraph Navegador
    W[Web app Next.js]
    P[Reproductor Pixel Streaming]
    V[Audio de voz WebRTC]
  end
  subgraph Plano de control
    API[API ASP.NET Core<br/>monolito modular]
    ORQ[Orquestador de sesiones<br/>módulo de la API al inicio]
    DB[(PostgreSQL)]
    R[(Redis)]
    S3[(Objetos S3)]
    GW[Gateway de señalización<br/>valida token]
  end
  subgraph Worker GPU
    DS[Unreal Dedicated Server]
    RA[Renderizador A + Wilbur A]
    RB[Renderizador B + Wilbur B]
    AG[Agente del worker]
  end
  W --> API
  P -. señalización WSS .-> GW
  GW --> RA & RB
  P <== vídeo, audio y entrada ==> RA & RB
  API --> DB & R & S3
  API --> ORQ --> AG
  AG --> DS & RA & RB
  RA & RB <--> DS
  DS --> API
  V -. señalización .-> API
```

## Despliegue

```mermaid
flowchart TB
  U1[Jugador A] & U2[Jugador B]
  subgraph Nube
    subgraph Pública
      LB[Proxy TLS 443]
      TURN[TURN<br/>gestionado o coturn]
    end
    subgraph Privada
      APP[API + gateway<br/>instancia pequeña sin GPU]
      DATA[(PostgreSQL y Redis)]
    end
    subgraph Red de workers
      GPU[1 VM GPU por pareja, bajo demanda<br/>servidor + 2 renderizadores]
    end
    OBJ[(Almacenamiento privado)]
  end
  U1 & U2 -->|HTTPS/WSS| LB --> APP --> DATA
  APP -->|control mTLS| GPU
  U1 & U2 <-->|SRTP por UDP| GPU
  U1 & U2 -.->|si no hay ruta directa| TURN -.-> GPU
  APP --> OBJ
  GPU -->|URL firmada| OBJ
```

## Secuencia de una sesión

```mermaid
sequenceDiagram
  actor A as Jugador A
  actor B as Jugador B
  participant API
  participant O as Orquestador
  participant W as Worker GPU
  A->>API: POST /worlds/{id}/sessions (Idempotency-Key)
  API->>API: valida que A pertenece a la pareja
  API-->>A: 201 WAITING_FOR_PARTNER
  B->>API: POST /sessions/{id}/join
  API->>O: ALLOCATING
  O->>W: reservar y arrancar (STARTING)
  W->>API: servidor listo
  W->>API: renderizadores conectados (CONNECTING)
  API-->>A: token de señalización y credenciales TURN temporales
  API-->>B: token de señalización y credenciales TURN temporales
  A->>W: WebRTC
  B->>W: WebRTC
  API->>API: ACTIVE
  loop cada cambio relevante y cada 60 s
    W->>API: guardar estado (con versión)
  end
  A->>API: salir
  B->>API: salir
  API->>W: SAVING
  W->>API: estado final
  API->>W: liberar GPU (TERMINATED)
```

## Máquina de estados

```mermaid
stateDiagram-v2
  [*] --> CREATED
  CREATED --> WAITING_FOR_PARTNER
  WAITING_FOR_PARTNER --> ALLOCATING
  ALLOCATING --> STARTING
  STARTING --> CONNECTING
  CONNECTING --> ACTIVE
  ACTIVE --> RECONNECTING
  RECONNECTING --> ACTIVE
  ACTIVE --> SAVING
  RECONNECTING --> SAVING: se agota el plazo
  SAVING --> TERMINATED
  WAITING_FOR_PARTNER --> TERMINATED: expira
  ALLOCATING --> FAILED
  STARTING --> FAILED
  CONNECTING --> FAILED
  SAVING --> FAILED
  FAILED --> TERMINATED: recursos liberados
```

Cada transición se aplica con `UPDATE ... WHERE state = <esperado> AND version = <leída>` y se registra en `session_events`. Repetir una orden no tiene efecto doble. Un proceso vigilante apaga cualquier worker sin sesión viva.

## Networking

```mermaid
flowchart LR
  N[Navegador] -->|TCP 443: web, API, señalización WSS| E[Proxy TLS]
  N -->|UDP 3478: STUN/TURN| T[TURN]
  N -->|TCP 443/TLS 5349: TURN de respaldo| T
  N <-->|UDP directo: DTLS-SRTP + canal de datos| R[Renderizador]
  T <--> R
  R <-->|UDP 7777, solo interno| D[Servidor dedicado]
```

Los puertos 7777 y 8888 nunca se exponen a internet.

## Diseño multijugador

| Dato | Quién manda | Cómo viaja |
|---|---|---|
| Posición y movimiento | servidor, con predicción en el cliente | `CharacterMovementComponent` |
| Objetos, puertas, inventario | servidor | RPC de petición + propiedades replicadas |
| Cámara | cada renderizador | no se replica |
| Fotos | API | se replica solo el identificador |
| Voz | navegadores | fuera de Unreal |
| Película/música | API (reloj) | cada navegador reproduce localmente |

Regla: el cliente **pide** ("quiero tomar la taza"); el servidor comprueba distancia, estado y permiso, y decide.

## Pipeline de renderizado

```mermaid
flowchart LR
  I[Entrada del navegador] --> G[Juego y render en Unreal] --> E[NVENC H.264] --> RTP[WebRTC] --> D[Decodificación por hardware] --> M[Pantalla]
```

Presupuesto a 60 FPS: 16.7 ms por fotograma. Con dos procesos en una GPU, cada uno dispone en la práctica de alrededor de la mitad del tiempo de GPU. Orden de prueba: TSR, Nanite, Virtual Shadow Maps, Lumen por software y, solo si sobra margen, ray tracing por hardware. Cada función se activa con una medición antes y después.
