# Informe de continuidad

**Fecha:** 2026-12-17

## Fase actual
Fase 0, análisis arquitectónico. Falta tu aprobación para cerrarla.

## Objetivo
Revisar el documento maestro, decidir qué se mantiene y qué cambia, y dejar listo el plan para la Fase 1.

## Archivos creados
- `README.md`, `.gitignore`, `.gitattributes` (Git LFS para activos de Unreal)
- `documentation/00` a `05` y este informe
- `persistence/postgresql/esquema_borrador.sql` y `prueba_aislamiento.sql`
- `tools/costes.py`

## Archivos modificados
`04-riesgos-y-decisiones.md` (ADR-09) y este informe.

## Añadido después
`documentation/06-ruta-sin-costes.md` y `game/web-prototype/` (servidor Node autoritativo con `npm test`).

## Decisiones tomadas
Ninguna definitiva. Las ADR-01 a ADR-08 están como **propuesta**.

## Pruebas ejecutadas y resultados
| Qué | Resultado |
|---|---|
| Esquema SQL y 4 comprobaciones de aislamiento, en PostgreSQL 16.15 local | Pasan |
| `tools/costes.py`, dos escenarios | Coincide con la tabla de costes |
| Sintaxis de los 7 diagramas Mermaid | Válida (solo sintaxis; no se vio cómo los dibuja GitHub) |

| Servidor `game/web-prototype`, `npm test` (Node 22) | 6 comprobaciones pasan: dos jugadores, velocidad limitada, misma posición, lámpara por distancia, sala llena y entrada inválida, salas aisladas |

| Cliente three.js: dos pestañas de Chrome contra el servidor local, con capturas | Cada una se ve como jugador 1 y 2, se mueven y la lámpara se enciende en ambas; solo se probó en un Chrome con renderizado por software |

| Cliente visual v2 (PBR, sombras, bloom, muebles con colisión, cámara orbitable), 2 y 1 pestañas de Chrome con capturas, y modo `calidad=baja` | Carga sin errores y se ve como se espera; **sin medir FPS reales** (renderizado por software) |
| `npm test` con colisión contra el árbol | 8 comprobaciones pasan |

| Casa completa (5 habitaciones, 44 piezas de muro, 7 puertas, 7 ventanas) y personajes nuevos: `npm test` (12 comprobaciones, incluido pasar de una habitación a otra) y capturas de Chrome de cada habitación, de los dos personajes de cerca, y de la tele y el monitor encendidos | Sin errores de JavaScript; **FPS sin medir** (renderizado por software); no se vio en una GPU real ni en Windows |

**No probado:** nada de Unreal, Pixel Streaming, nube ni red. Los precios y datos de versiones vienen de búsquedas web de hoy y no se contrastaron con las consolas de los proveedores.

## Errores pendientes
- No confirmé si existe L4 en alguna región de México (AWS o Google). Hay que mirar la consola (ya no es prioritario sin nube).
- El esquema usa RLS, que solo protege si la API usa un rol sin privilegios especiales.
- Falta decidir qué pasa con recuerdos compartidos al borrar una cuenta.

## Respuestas recibidas (2026-12-17)
Sin pagos; jugadores en cualquier lugar; idea para entretener, sin plan de negocio; desarrollo en solitario; quiere que yo suba todo el código. No dio datos de su PC.

## Próxima tarea
(Hecho: casa completa y personajes más detallados.) Publicar el prototipo gratis para jugar a distancia (hay que revisar condiciones de hosting) y empezar a sustituir los bloques por mejores modelos y animaciones. Sigue pendiente que confirmes ADR-09.

## Instrucciones para continuar
```bash
git clone https://github.com/ISandBi/lifelove.git
cd lifelove
```
Lee `documentation/06-ruta-sin-costes.md`. Para probar el servidor: `cd game/web-prototype && npm install && npm test`.
