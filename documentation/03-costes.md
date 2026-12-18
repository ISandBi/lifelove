# Costes

Precios de referencia de diciembre 2026, a demanda, `us-east-1`: [g6.xlarge USD 0.8048/h](https://www.doit.com/compute/compute/aws/us-east-1/g6.xlarge), [g6.2xlarge USD 0.9776/h](https://compute.doit.com/spot/us-east-1/g6.2xlarge), salida a internet [USD 0.09/GB](https://egresscost.com/aws/data-transfer-pricing) (primer tramo). Verificar en AWS antes de contratar.

## Por pareja, 12 Mbps por jugador

| Uso al mes | A: dos g6.xlarge | B: una g6.2xlarge |
|---|---|---|
| 20 h | USD 51.63 | USD 38.99 |
| 120 h (4 h/día) | USD 309.79 | USD 233.95 |
| 240 h (8 h/día) | USD 619.58 | USD 467.90 |

Solo GPU + transferencia. Faltan TURN, backend, base de datos, almacenamiento y observabilidad.

**Conclusión:** con 4 horas diarias, el coste queda muy por encima de una suscripción de consumo normal. La estrategia B todavía no está probada.

```bash
python3 tools/costes.py --horas 20 --mbps 8
```

## Otros datos

- A 20 Mbps y 120 h, solo la transferencia son USD 194.
- Si el tráfico pasa por TURN de Cloudflare se suma [USD 0.05/GB](https://developers.cloudflare.com/realtime/turn/faq/) tras 1,000 GB gratis al mes por cuenta.
- Runpod publica L4 a [USD 0.69/h](https://www.runpod.io/gpu-models/l4), pero sin UDP no sirve para este streaming.
- Google Cloud ofrece L4 (G2) en EE. UU. desde unos [USD 0.71/h en us-central1](https://gpucompare.com/gpu/nvidia-l4); falta cotizar su transferencia.

## Medición (Fase 3)

Por sesión se guardan: segundos de GPU por tipo de instancia, bytes enviados (estadísticas WebRTC) y bytes por TURN. Coste = uso × tarifa vigente, guardando la tarifa usada. Panel en Grafana: coste por pareja y por hora, y alerta de GPU sin sesión.
