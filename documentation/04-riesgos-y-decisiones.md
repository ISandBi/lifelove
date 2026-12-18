# Riesgos y decisiones

## Registro de riesgos

P = probabilidad, I = impacto (A alto, M medio, B bajo). Son juicios iniciales, no mediciones.

| ID | Riesgo | P | I | Mitigación | Se cierra en |
|---|---|---|---|---|---|
| R1 | Coste mayor que lo que pagaría una pareja | A | A | medir, estrategia B, límite de horas | F2 |
| R2 | Una L4 no sostiene dos renderizados | M | A | benchmark temprano, bajar calidad o usar dos GPU | F2 |
| R3 | Fuga de memoria / inestabilidad de PS2 | M | A | prueba de 2 h, Linux Vulkan, reinicio entre sesiones | F2 |
| R4 | Latencia alta (sin L4 en México) | M | A | medir varias regiones | F2 |
| R5 | Sin cuota o capacidad de GPU | M | A | pedir cuota pronto, segundo proveedor | F2 |
| R6 | Arranque en frío de varios minutos | A | M | imagen preparada, sala de espera | F3 |
| R7 | PC de desarrollo insuficiente para compilar el motor | ? | A | confirmar hardware | F1 |
| R8 | Arte de alta calidad sin artista | A | A | recursos con licencia, escena pequeña | F5 |
| R9 | Acceso a señalización o fotos de otra pareja | M | A | gateway con token, RLS, URL firmadas, pruebas negativas | F3–F4 |
| R10 | GPU huérfana generando gasto | M | A | vigilante, tope de duración, alerta de presupuesto | F3 |
| R11 | Contenido de terceros sin licencia (cine, música) | M | A | solo contenido propio o autorizado; revisión legal | F6 |
| R12 | Secretos subidos a repositorio público | M | A | `.gitignore`, escaneo de secretos de GitHub | continuo |

## Decisiones (ADR)

| ID | Decisión | Estado | Alternativa descartada y por qué |
|---|---|---|---|
| ADR-01 | Servidor dedicado + un renderizador por jugador | propuesta | stream compartido: una sola cámara |
| ADR-02 | UE 5.8.x | propuesta | 5.9: recién publicada |
| ADR-03 | Linux en producción | por validar | Windows: coste de licencia y fuga reportada en D3D12 |
| ADR-04 | Backend monolito modular .NET 10 | propuesta | microservicios: complejidad sin necesidad |
| ADR-05 | Voz navegador a navegador | propuesta | voz en Unreal: más latencia y carga |
| ADR-06 | Medios reproducidos en el navegador | propuesta | dentro del stream: calidad y licencias |
| ADR-07 | Runpod fuera del streaming | propuesta | sin UDP |
| ADR-08 | Sin Kubernetes ni colas en el MVP | propuesta | un script y el orquestador bastan |

"Propuesta" pasa a "aceptada" cuando tú la confirmes.

## Cambio del 2026-12-17: sin costes
| ADR-09 | Ruta principal: web nativa con servidor autoritativo; Unreal y la nube de GPU quedan en pausa | propuesta | ver [ruta sin costes](06-ruta-sin-costes.md) |
