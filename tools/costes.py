#!/usr/bin/env python3
"""Coste mensual estimado por pareja (GPU + transferencia).

No incluye TURN, backend, base de datos, almacenamiento ni observabilidad.
No descuenta los 100 GB gratuitos de AWS, que son por cuenta y no por pareja.
"""
import argparse

ESTRATEGIAS = {  # USD/hora a demanda, us-east-1, diciembre 2026
    "A: 2 x g6.xlarge": 2 * 0.8048,
    "B: 1 x g6.2xlarge": 0.9776,
}


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--horas", type=float, default=120, help="horas de juego al mes")
    p.add_argument("--mbps", type=float, default=12, help="bitrate por jugador")
    p.add_argument("--usd-gb", type=float, default=0.09, help="precio del GB de salida")
    a = p.parse_args()
    if min(a.horas, a.mbps, a.usd_gb) < 0:
        p.error("los valores no pueden ser negativos")

    gb_hora = a.mbps * 3600 / 8 / 1000 * 2
    print(f"{a.horas:g} h/mes, {a.mbps:g} Mbps por jugador, {gb_hora:.1f} GB/h por pareja")
    for nombre, tarifa in ESTRATEGIAS.items():
        gpu = tarifa * a.horas
        red = gb_hora * a.usd_gb * a.horas
        print(f"{nombre:20} GPU {gpu:8.2f}  red {red:8.2f}  total {gpu + red:8.2f} USD")


if __name__ == "__main__":
    main()
