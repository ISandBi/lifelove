# Ruta sin costes

Restricción nueva (2026-12-17): **no usar nada de pago**. Jugadores "en cualquier lugar del mundo", proyecto de entretenimiento, desarrollo en solitario.

## Qué cambia

| Pieza del plan original | Con coste cero |
|---|---|
| GPU en la nube + Pixel Streaming | **No es posible.** Una GPU cuesta por hora aunque se apague sola, y jugadores repartidos por el mundo imposibilitan una región cercana para todos |
| Servidores TURN, base de datos y almacenamiento gestionados | Solo niveles gratuitos, con límites que pueden cambiar |
| Unreal en el navegador | Posible en 5.9 con el nuevo target web (WebGPU), pero es **experimental** y de una semana de vida; no se debe cimentar un proyecto en eso aún |

El proyecto de calidad gráfica tipo AAA y cero costes de hosting no son compatibles hoy. Conviene decidir qué pesa más.

## Opciones comparadas

| | A. Unreal local + servidor dedicado | B. Web nativa (three.js + servidor autoritativo) | C. Unreal 5.9 web (experimental) |
|---|---|---|---|
| Coste | 0 para ti; los jugadores instalan | 0 con hosting gratuito | 0 de hosting |
| Gráficos | los mejores | medios, bien hechos | altos, con riesgos |
| Jugadores sin GPU ni instalación | no | **sí** | depende del WebGPU de cada PC |
| Riesgo técnico | medio | bajo | alto |
| Reutiliza lo ya diseñado | sí | modelo de datos, API, protocolo | parcial |

**Recomendación (propuesta, ADR-09):** empezar por **B** como producto jugable y gratuito, porque es la única que cumple "no pago" y "sin instalar". Dejar A y la nube como evolución si algún día hay presupuesto; el protocolo del mundo (cliente pide, servidor decide) es el mismo en las tres.

El servidor de esta idea ya existe como prototipo en [`game/web-prototype`](../game/web-prototype): dos jugadores, un mundo, velocidad limitada y lámpara con comprobación de distancia, todo decidido por el servidor.

## Lo que sigue valiendo del análisis
Modelo de datos, API, aislamiento por pareja, estados de sesión (simplificados), seguridad, medios en el navegador y voz navegador a navegador (WebRTC entre pares con STUN gratuito).

## Límite honesto de la voz gratis
WebRTC directo funciona en la mayoría de redes, pero sin TURN algunas parejas (redes corporativas, algunos móviles) no conectarán. Se acepta en el MVP.

## Alojamiento gratuito
Hay opciones de nivel gratuito para sitio estático y servidor pequeño, pero sus condiciones cambian y las comprobaré antes de elegir una, no ahora.
