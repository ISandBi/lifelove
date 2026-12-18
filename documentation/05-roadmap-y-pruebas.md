# Roadmap, tareas y pruebas

## Fases y puerta de salida

| Fase | Entrega | No se avanza hasta que |
|---|---|---|
| 0 | este análisis | respondas las preguntas abiertas |
| 1 | prototipo local | dos clientes ven el mismo mundo con cámaras propias |
| 2 | una sesión en la nube | 2 h estables, con FPS, latencia y coste medidos; **decisión de seguir o ajustar** |
| 3 | orquestador | 20 arranques y paradas sin recursos huérfanos |
| 4 | backend y web | pruebas de aislamiento entre parejas en verde |
| 5 | gameplay | criterios del MVP |
| 6 | temporadas y contenido | cambiar de temporada no borra progreso |
| 7 | producción | pruebas de carga y de restauración de copias |

No pongo fechas: dependen de tu equipo y tus horas.

## Tareas priorizadas

**Fase 1**
1. Confirmar PC de desarrollo e instalar UE 5.8 (binario del launcher).
2. Proyecto C++ base y repositorio con Git LFS.
3. Personaje y movimiento replicado; probar en el editor con *Play As Client* y 2 jugadores.
4. Interacción autoritativa: puerta, lámpara, taza.
5. Guardar y cargar el estado del mundo en archivo local.
6. Compilar el motor desde código y empaquetar el target `Server`.
7. Pixel Streaming 2 local con dos navegadores.

**Fase 2**
8. Pedir cuota de GPU.
9. Benchmark A contra B con la misma escena.
10. Prueba de estabilidad de 2 h.
11. STUN/TURN y conexión desde dos redes externas.
12. Medir latencia y coste.

## Pruebas necesarias

| Prueba | Cómo | Aprueba si |
|---|---|---|
| Sincronización | mover y usar objetos en ambos | mismo estado en los dos, sin divergencia |
| Autoridad | cliente pide tomar un objeto lejano | el servidor lo rechaza |
| Rendimiento | `stat unit`, `nvidia-smi`, 30 min | p95 del fotograma ≤ 16.7 ms (o 33 ms si se acepta 30 FPS) |
| Estabilidad | 2 h con dos espectadores | memoria sin crecimiento continuo, sin caídas |
| Red | `getStats()` de WebRTC | RTT < 50 ms, jitter < 20 ms, pérdida < 1 % |
| Latencia total | cámara lenta del clic a la pantalla | < 120 ms |
| Reconexión | cortar Wi-Fi 15 s | vuelve a la misma sesión |
| Persistencia | matar procesos y reabrir | se conserva lo guardado |
| Aislamiento | pareja C pide recursos de A/B | siempre 404 o conexión rechazada |
| Liberación | cerrar, fallar y abandonar | GPU apagada en el plazo definido |

## Criterios de aceptación de la Fase 0

- [ ] Has leído la revisión.
- [ ] Aceptas o cambias los ADR.
- [ ] Respondidas las preguntas de [CONTINUIDAD](CONTINUIDAD.md).

Los 15 criterios del MVP de tu documento se mantienen sin cambios.
