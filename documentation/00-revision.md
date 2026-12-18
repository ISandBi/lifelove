# Revisión arquitectónica (Fase 0)

Fecha: 2026-12-17. Estado de todo el documento: **diseñado**. Nada de Unreal se ha compilado ni probado.

## Veredicto

La topología propuesta (un servidor dedicado sin vídeo y un proceso de renderizado por jugador) es **viable y es la correcta**: es el multijugador normal de Unreal donde cada "cliente" corre en la nube y se transmite por Pixel Streaming.

Lo que **no** está demostrado es la combinación "calidad muy alta + dos renderizados en una L4 + 1080p60", ni que el coste permita venderlo.

## 1. ¿Es viable?

| Aspecto | Valoración |
|---|---|
| Técnico (mundo compartido, dos cámaras) | Viable, con tecnología estándar |
| Gráfico (L4, 1080p60) | Por demostrar; el referente GTA VI no es realista como meta |
| Económico | El mayor riesgo. Ver [costes](03-costes.md) |
| Operativo (arranque bajo demanda) | Viable, pero el arranque en frío puede tardar minutos |

## 2. Qué hay que rediseñar

| Del documento original | Cambio propuesto | Motivo |
|---|---|---|
| Runpod como proveedor | Descartarlo para streaming | Sus Pods no admiten UDP ni Windows ([docs](https://docs.runpod.io/pods/overview)) |
| Voz dentro del juego | Audio WebRTC directo entre navegadores | Menos latencia, no pasa por Unreal, no hay nada que grabar en el servidor |
| Películas y música dentro del stream | Reproducir en el navegador con reloj sincronizado | Pierde calidad al recodificar y retransmitir contenido con licencia o DRM tiene restricciones legales |
| Señalización de referencia expuesta | Gateway propio con token delante de Wilbur | El servidor de referencia es un ejemplo; no aísla parejas por sí mismo |
| Estados de sesión | Añadir `FAILED` | La lista original no tiene cómo representar un error |
| Coste de transferencia como nota | Tratarlo como coste principal | En AWS cuesta casi lo mismo que la GPU |
| 15 carpetas iniciales | Crear cada una cuando tenga contenido | El documento mismo pide no crear carpetas vacías |

## 3. Problemas que podrían impedir el funcionamiento

1. **Fuga de memoria abierta en Pixel Streaming 2 (UE 5.8).** Reportada en Windows + D3D12 + NVENC, de alrededor de 1 GB/min o más ([issue 954](https://github.com/EpicGames/PixelStreamingInfrastructure/issues/954), consultado en una copia del 27-09-2026). Hay que reproducirla o descartarla antes de la Fase 2. En la nube se propone Linux + Vulkan, que también debe probarse.
2. **GPU compartida.** Dos procesos Unreal duplican VRAM y trabajo. Dos motores NVENC codifican dos vídeos, pero no ayudan a renderizar.
3. **Redes restrictivas.** Si UDP está bloqueado se necesita TURN sobre TCP/TLS, con más latencia.
4. **Arranque.** Encender GPU + cargar Unreal + compilar shaders. Se necesita imagen preparada y shaders precompilados.
5. **Autoplay y micrófono.** El navegador exige un gesto del usuario para reproducir audio y permiso para el micrófono.
6. **Física compartida.** Replicar física libre es frágil. Los objetos deben moverse por acciones autoritativas (tomar, colocar), no por simulación libre.
7. **Activos binarios en Git.** Los `.uasset` no se pueden fusionar y requieren Git LFS con cuota limitada.

## 4. Qué es demasiado caro

- **Dos GPU por pareja** a demanda.
- **Transferencia de salida** a 12–20 Mbps por jugador.
- **GPU encendidas en espera** para evitar el arranque en frío.
- **Un mundo grande con calidad AAA**: el coste principal ahí es la producción de arte, no el servidor.

## 5. Hipótesis sin verificar

- Que una L4 sostenga dos renderizados a 1080p60.
- Latencia menor de 100–120 ms desde donde viven los jugadores. **No encontré L4 en regiones de México**: Querétaro (GCP) no aparece con G2 y México (AWS) no aparece en las listas de regiones de G6 consultadas. Confirmar en la consola de cada proveedor.
- Que ambos jugadores estén en regiones compatibles (no se sabe dónde vive cada uno).
- 8 GB de RAM y 20 Mbps como mínimos del jugador.
- Precios: cambian; los de este repositorio son de diciembre 2026.
- Que las parejas paguen lo que cuesta.

## 6. Compatibilidad a validar

| Tecnología | Fijar | Qué validar |
|---|---|---|
| Unreal Engine | **5.8.x** | UE 5.9 salió el 10-12-2026 y la infraestructura de Pixel Streaming aún no listaba rama 5.9 (copia de octubre). Revisar de nuevo en Fase 2 |
| Pixel Streaming Infrastructure | rama `UE5.8` | Debe coincidir con la versión del motor |
| Servidor dedicado | motor compilado desde código | Epic lo exige para empaquetar el target `Server` ([guía](https://dev.epicgames.com/documentation/en-us/unreal-engine/setting-up-dedicated-servers-in-unreal-engine)) |
| Linux + Vulkan + NVENC | — | Lumen, Nanite y estabilidad del encoder |
| .NET | 10 (LTS) | — |
| PostgreSQL | 16 o posterior | El borrador SQL se probó solo en 16.15 |
| Next.js / React | última estable al iniciar Fase 4 | Librería de frontend de Pixel Streaming dentro de React |
| Licencia Unreal | EULA del 10-12-2026 | Regalía del 5 % por encima de USD 1 M por producto; revisar [el texto](https://www.unrealengine.com/eula/unrealengine) antes de cobrar |

## 7. Cómo implementar los dos procesos de renderizado

1. Un solo proyecto Unreal con dos targets: `Game` (renderizado) y `Server` (dedicado).
2. Cada renderizador es el build `Game` arrancado hacia el servidor, con su propio identificador de streamer y su propio Wilbur:

```bash
# Ilustrativo: nombres y argumentos se validan en la Fase 2
./MistletoeServer.sh /Game/Maps/Apartment -port=7777 -log
./Mistletoe.sh 127.0.0.1:7777?Ticket=<A> -RenderOffScreen -PixelStreamingConnectionURL=ws://127.0.0.1:8888
./Mistletoe.sh 127.0.0.1:7777?Ticket=<B> -RenderOffScreen -PixelStreamingConnectionURL=ws://127.0.0.1:8889
```

3. El servidor valida el `Ticket` en `AGameModeBase::PreLogin` y asigna el personaje. El ticket es de un solo uso y caduca.
4. La entrada del navegador llega por el canal de datos a **su** renderizador; Unreal la replica al servidor como en cualquier cliente. Cada cámara es local a su proceso.
5. El gateway solo permite que el navegador de A se conecte al Wilbur de A.

Ventaja de separar procesos: si los jugadores viven lejos, **cada renderizador puede ir en una región cercana a su jugador** y ambos conectarse al mismo servidor. Es una opción posterior al MVP.

## 8. Estrategia para el MVP

1. **Local primero**, coste cero en nube: apartamento en bloques (sin arte), dos clientes, servidor dedicado, tres interacciones (puerta, lámpara, tomar/dejar una taza).
2. **Una sola máquina en la nube** con los tres procesos (estrategia B), probada contra la estrategia A con la misma escena.
3. Arte de calidad solo después de saber cuánto presupuesto de GPU hay.
4. Sin orquestador complejo: en Fase 2 el arranque es un script.

## 9. Cómo bajar el coste por pareja

En orden de impacto probable:

1. Sesiones bajo demanda y apagado por inactividad (una GPU olvidada encendida un mes en AWS g6.xlarge son unos USD 590).
2. Estrategia B (una máquina por pareja): cerca del 39 % menos en cómputo, si el rendimiento alcanza.
3. Bitrate adaptable, 720p opcional y AV1 donde el navegador lo decodifique por hardware.
4. Proveedor con transferencia más barata (pendiente de cotizar).
5. Instancias spot guardando el estado continuamente (pueden interrumpirse).
6. Límite de horas en el plan que se venda.

**Alternativa que conviene conocer:** si el juego se instalara y renderizara en la PC de cada quien, la nube costaría centavos por hora. Contradice tu requisito de no instalar y de no exigir GPU, así que **no cambio la arquitectura**; lo dejo registrado por si el coste lo vuelve necesario.

## 10. Riesgos a resolver antes del juego completo

1. Rendimiento real de dos renderizados en una L4.
2. Fuga de memoria / estabilidad de Pixel Streaming 2 en sesiones de 2 horas.
3. Latencia desde las ubicaciones reales de dos jugadores.
4. Coste por hora medido y precio que alguien pagaría.
5. Disponibilidad y cuota de GPU en la región elegida.
6. Quién producirá el arte y las animaciones.
