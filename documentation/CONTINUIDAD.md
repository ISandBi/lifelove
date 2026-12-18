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
Ninguno (repositorio vacío al empezar).

## Decisiones tomadas
Ninguna definitiva. Las ADR-01 a ADR-08 están como **propuesta**.

## Pruebas ejecutadas y resultados
| Qué | Resultado |
|---|---|
| Esquema SQL y 4 comprobaciones de aislamiento, en PostgreSQL 16.15 local | Pasan |
| `tools/costes.py`, dos escenarios | Coincide con la tabla de costes |
| Sintaxis de los 7 diagramas Mermaid | Válida (solo sintaxis; no se vio cómo los dibuja GitHub) |

**No probado:** nada de Unreal, Pixel Streaming, nube ni red. Los precios y datos de versiones vienen de búsquedas web de hoy y no se contrastaron con las consolas de los proveedores.

## Errores pendientes
- No confirmé si existe L4 en alguna región de México (AWS o Google). Hay que mirar la consola.
- El esquema usa RLS, que solo protege si la API usa un rol sin privilegios especiales.
- Falta decidir qué pasa con recuerdos compartidos al borrar una cuenta.

## Preguntas para ti
1. **PC de desarrollo:** sistema operativo, GPU (modelo y VRAM), RAM y espacio libre. Define si UE 5.8 y el compilado del motor son posibles y si la Fase 1 se hace en local.
2. **Presupuesto** mensual para pruebas en nube, y si tienes cuenta de AWS o Google con cuota de GPU.
3. **Dónde viven los dos jugadores** (ciudades). Determina la región a probar.
4. **Modelo de negocio previsto** (gratis, suscripción, precio). Con el coste actual esto decide si el proyecto es viable.
5. **Equipo:** ¿trabajas solo? ¿quién hará arte y animación?
6. **Cómo prefieres trabajar:** entiendo que quieres ver los avances en el repositorio. Si prefieres, como en otros proyectos tuyos, escribir tú las piezas centrales y que yo revise y explique, lo adaptamos desde la Fase 1.

## Próxima tarea
Con tus respuestas, ajusto las ADR y empiezo la Fase 1: proyecto Unreal base con personaje, movimiento replicado y dos clientes en un servidor dedicado.

## Instrucciones para continuar
```bash
git clone https://github.com/ISandBi/lifelove.git
cd lifelove
```
Lee `documentation/00-revision.md` y responde las preguntas. Después dime "Fase 1".
