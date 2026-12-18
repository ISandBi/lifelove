# MISTLETOE — A Life Together

Videojuego social cooperativo en 3D para parejas que viven separadas. Se renderiza en la nube y se juega desde el navegador (Unreal Engine 5 + Pixel Streaming 2).

**Estado:** Fase 0 (análisis arquitectónico). Todavía no hay código del juego.

## Leer en este orden

1. [Revisión arquitectónica](documentation/00-revision.md): viabilidad, problemas y respuestas
2. [Arquitectura y diagramas](documentation/01-arquitectura.md)
3. [Datos y APIs](documentation/02-datos-y-apis.md)
4. [Costes](documentation/03-costes.md)
5. [Riesgos y decisiones](documentation/04-riesgos-y-decisiones.md)
6. [Roadmap, tareas y pruebas](documentation/05-roadmap-y-pruebas.md)
7. [Ruta sin costes](documentation/06-ruta-sin-costes.md): el plan realista con cero gasto
8. [Continuidad](documentation/CONTINUIDAD.md): dónde vamos y qué sigue

## Obtener los avances

```bash
git clone https://github.com/ISandBi/lifelove.git   # la primera vez
git pull                                            # después
```

## Estructura actual

```
documentation/            análisis y diseño
persistence/postgresql/   borrador del esquema y su prueba
tools/                    calculadora de costes
game/web-prototype/       prototipo jugable en el navegador (Node + three.js)
```

Las demás carpetas (`backend/`, `frontend/`, `game/`, `infrastructure/`) se crean cuando tengan contenido.

> Este repositorio es **público**. No subas contraseñas, llaves, archivos `.env`, fotografías reales ni datos de usuarios.
