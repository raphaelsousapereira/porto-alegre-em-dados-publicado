#!/usr/bin/env python3
"""Grava a temperatura medida nos aeroportos do RS, de hora em hora, desde a meia-noite de ontem em Brasília.

Uso: python tempo/robo_medicao.py --saida saida/medicao.json

Fonte: boletins METAR redistribuídos pelo Aviation Weather Center (NOAA). Só usa a biblioteca padrão.
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone

BRASILIA = timedelta(hours=-3)
ESTACOES = {
    "SBPA": ("Porto Alegre", "Aeroporto Salgado Filho"), "SBCO": ("Canoas", "Base Aérea de Canoas"),
    "SBCX": ("Caxias do Sul", "Aeroporto Hugo Cantergiani"), "SBSM": ("Santa Maria", "Base Aérea de Santa Maria"),
    "SBPK": ("Pelotas", "Aeroporto de Pelotas"), "SBBG": ("Bagé", "Aeroporto de Bagé"),
    "SBUG": ("Uruguaiana", "Aeroporto de Uruguaiana"), "SBPF": ("Passo Fundo", "Aeroporto de Passo Fundo"),
    "SBNM": ("Santo Ângelo", "Aeroporto de Santo Ângelo"),
}


def monta(boletins, agora):
    """Uma medição por hora cheia: o boletim comum (METAR) mais próximo, a no máximo 20 minutos."""
    local = agora + BRASILIA
    inicio = local.replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=1)
    est = {}
    for b in boletins:
        cod, t = b.get("icaoId"), b.get("temp")
        if cod not in ESTACOES or t is None or not -15 <= t <= 48 or not re.match(r"METAR\b", b.get("rawOb", "")):
            continue
        quando = datetime.fromtimestamp(b["obsTime"], timezone.utc) + BRASILIA
        cheia = (quando + timedelta(minutes=30)).replace(minute=0, second=0, microsecond=0)
        desvio = abs((quando - cheia).total_seconds())
        if quando > local + timedelta(minutes=10) or cheia < inicio or desvio > 1200:
            continue
        e = est.setdefault(cod, {"cidade": ESTACOES[cod][0], "nome": ESTACOES[cod][1], "lat": b["lat"], "lon": b["lon"], "h": {}})
        h = f"{cheia:%Y-%m-%dT%H:00}"
        if h not in e["h"] or desvio < e["h"][h][1]:
            e["h"][h] = (t, desvio)
    for e in est.values():
        e["h"] = {h: v[0] for h, v in sorted(e["h"].items())}
    return {"fonte": "METAR, via Aviation Weather Center (NOAA)", "coleta": f"{local:%Y-%m-%dT%H:%M}", "estacoes": est}


def busca():
    url = "https://aviationweather.gov/api/data/metar?format=json&hours=48&ids=" + ",".join(ESTACOES)
    for n in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "mapa-do-tempo/1.0"}), timeout=60) as r:
                return json.load(r)
        except (OSError, ValueError):
            if n == 3:
                raise
            time.sleep(10 * (n + 1))


def principal():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--saida", required=True)
    a = ap.parse_args()
    m = monta(busca(), datetime.now(timezone.utc))
    if not m["estacoes"]:
        raise SystemExit("Nenhuma medição recebida. O arquivo anterior continua valendo.")
    os.makedirs(os.path.dirname(os.path.abspath(a.saida)), exist_ok=True)
    with open(a.saida, "w") as f:
        json.dump(m, f, separators=(",", ":"), ensure_ascii=False)
    for cod, e in sorted(m["estacoes"].items()):
        h = max(e["h"])
        print(f"  {cod} {e['cidade']}: {e['h'][h]} °C às {h[11:]} ({len(e['h'])} horas)")


if __name__ == "__main__":
    sys.exit(principal())
