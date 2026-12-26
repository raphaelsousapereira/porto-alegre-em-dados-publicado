#!/usr/bin/env python3
"""Baixa a previsão do modelo IFS (ECMWF, dados abertos CC BY 4.0) e grava o arquivo lido pelo mapa do tempo.

Uso: python tempo/robo_previsao.py --saida saida/previsao.json [--cache pasta]

São 168 horas a partir da meia-noite de hoje em Brasília. Cada hora vem da rodada mais recente que a cobre. O ECMWF
publica de 3 em 3 horas até 144 e de 6 em 6 depois; o robô interpola entre elas. Os arquivos são globais: baixamos só
os trechos das variáveis usadas e guardamos o recorte do Rio Grande do Sul.
Se faltar dado ou um valor sair do plausível, termina com erro e não grava nada: vale o arquivo anterior.
"""
import argparse
import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

import numpy as np

BRASILIA = timedelta(hours=-3)
HORAS = 168
PASSO = 0.25
NORTE, SUL, OESTE, LESTE = -26.0, -34.5, -58.5, -48.5
NX = round((LESTE - OESTE) / PASSO) + 1
NY = round((NORTE - SUL) / PASSO) + 1
BASE = "https://data.ecmwf.int/forecasts"
PARALELOS = 4
PARAMS = ("2t", "2d", "10u", "10v", "10fg", "tp", "tcc", "msl", "mucape")
APELIDOS = {"10fg3": "10fg"}  # a rajada muda de nome entre os passos 93 e 144
SEM_PASSO_ZERO = {"10fg", "tp"}  # valem para o intervalo que termina no passo
# nome no arquivo: (k, o, mínimo e máximo plausíveis); valor = byte * k + o. A chuva usa (byte / 40) ** 2.
CODIFICA = {
    "temp": (0.25, -10, -25, 50), "u": (1, -128, -200, 200), "v": (1, -128, -200, 200), "rajada": (0.6, 0, 0, 300),
    "nuvem": (0.5, 0, 0, 100.5), "umid": (0.5, 0, 0, 100.5), "press": (0.25, 980, 940, 1060),
}


class AindaNao(Exception):
    """O arquivo ainda não foi publicado."""


def alcance(rodada):
    return 240 if rodada.hour % 12 == 0 else 144


def intervalo(horas):
    """Passos publicados (a, b) com a < horas <= b."""
    n = 3 if horas <= 144 else 6
    b = -(-horas // n) * n
    return b - n, b


def planeja(inicio, rodada):
    """Para cada hora, (rodada, a, b, peso de b): a rodada mais nova que cobre a hora com 1 h ou mais de antecedência."""
    plano = []
    for h in range(HORAS):
        alvo, r = inicio + timedelta(hours=h), rodada
        while True:
            p = int((alvo - r).total_seconds() // 3600)
            if p >= 1 and intervalo(p)[1] <= alcance(r):
                break
            r -= timedelta(hours=6)
        a, b = intervalo(p)
        plano.append((r, a, b, (p - a) / (b - a)))
    return plano


def arquivos(plano):
    return sorted({(r, p) for r, a, b, _ in plano for p in (a, b)})


def codigo_do_ceu(chuva, nuvem, cape):
    """Código WMO aproximado. Trovoada é estimativa: chuva com ar instável (CAPE), não descarga observada."""
    return np.select(
        [(chuva >= 0.5) & (cape >= 1500), chuva >= 4, chuva >= 0.5, chuva >= 0.1, nuvem >= 85, nuvem >= 45, nuvem >= 15],
        [95, 65, 61, 51, 3, 2, 1], 0).astype("uint8")


def umidade(t, td):
    """Umidade relativa (%) por temperatura e ponto de orvalho em °C (Magnus)."""
    def e(x):
        return np.exp(17.625 * x / (243.04 + x))
    return np.clip(100 * e(td) / e(t), 0, 100)


def pede(url, faixa=None, tentativas=5):
    cab = {"User-Agent": "mapa-do-tempo/1.0"}
    if faixa:
        cab["Range"] = f"bytes={faixa[0]}-{faixa[0] + faixa[1] - 1}"
    for n in range(tentativas):
        espera = 4 * (n + 1)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=cab), timeout=60) as r:
                dado = r.read()
            if faixa and len(dado) != faixa[1]:
                raise ConnectionError("trecho incompleto")
            return dado
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise AindaNao(url) from None
            if e.code in (401, 403):
                raise SystemExit(f"O ECMWF recusou o pedido ({e.code}). O arquivo anterior continua valendo.") from None
            if e.code == 429:
                espera = 30
            if n == tentativas - 1:
                raise
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if n == tentativas - 1:
                raise
        time.sleep(espera)


def endereco(r, p):
    return f"{BASE}/{r:%Y%m%d}/{r:%H}z/ifs/0p25/oper/{r:%Y%m%d%H}0000-{p}h-oper-fc"


def rodada_completa(agora):
    """A rodada mais nova que já publicou o último passo."""
    r = agora - timedelta(hours=5)  # antes disso o ECMWF ainda não abriu os dados
    r = r.replace(hour=r.hour // 6 * 6, minute=0, second=0, microsecond=0)
    for _ in range(6):
        try:
            pede(endereco(r, alcance(r)) + ".index")
            return r
        except AindaNao:
            r -= timedelta(hours=6)
    raise SystemExit("Nenhuma rodada completa do ECMWF nas últimas 36 horas.")


def trechos(indice, p):
    """{parâmetro: (posição, tamanho)} no índice de um passo."""
    t = {}
    for linha in indice.decode().splitlines():
        x = json.loads(linha)
        nome = APELIDOS.get(x["param"], x["param"])
        if x["levtype"] == "sfc" and nome in PARAMS:
            t[nome] = (x["_offset"], x["_length"])
    falta = set(PARAMS) - set(t) - (SEM_PASSO_ZERO if p == 0 else set())
    if falta:
        raise SystemExit(f"Passo {p}: faltam {sorted(falta)}.")
    return t


def recorta(dado, nome, p):
    """Recorte do RS, em linhas de norte a sul e colunas de oeste a leste."""
    import eccodes as ec
    g = ec.codes_new_from_message(dado)
    try:
        if ec.codes_get(g, "endStep") != p:
            raise SystemExit(f"{nome}: passo {ec.codes_get(g, 'endStep')} no lugar de {p}.")
        ni, nj = ec.codes_get(g, "Ni"), ec.codes_get(g, "Nj")
        d = ec.codes_get(g, "iDirectionIncrementInDegrees")
        if abs(d - PASSO) > 1e-6 or ec.codes_get(g, "jScansPositively") or ec.codes_get(g, "iScansNegatively"):
            raise SystemExit("Grade diferente da esperada.")
        lat, lon = ec.codes_get(g, "latitudeOfFirstGridPointInDegrees"), ec.codes_get(g, "longitudeOfFirstGridPointInDegrees")
        j = round((lat - NORTE) / d)
        i = (round((OESTE - lon) / d) + np.arange(NX)) % ni
        return ec.codes_get_values(g).reshape(nj, ni)[j:j + NY][:, i].copy()
    finally:
        ec.codes_release(g)


def baixa(r, p, cache):
    """{parâmetro: recorte} de um passo."""
    caminho = os.path.join(cache, f"ifs.{r:%Y%m%d%H}.{p:03d}.npz") if cache else None
    if caminho and os.path.exists(caminho):
        with np.load(caminho) as z:
            return dict(z)
    url = endereco(r, p)
    c = {}
    for nome, faixa in trechos(pede(url + ".index"), p).items():
        dado = pede(url + ".grib2", faixa)
        if dado[:4] != b"GRIB" or dado[-4:] != b"7777":
            raise SystemExit(f"{url}: {nome} não é GRIB completo.")
        c[nome] = recorta(dado, nome, p)
    if caminho:
        np.savez(caminho, **c)
    return c


def monta(plano, campos):
    s = {n: [] for n in ("temp", "td", "chuva", "u", "v", "rajada", "nuvem", "press", "cape")}
    instantaneos = {"temp": ("2t", 1, -273.15), "td": ("2d", 1, -273.15), "u": ("10u", 3.6, 0), "v": ("10v", 3.6, 0),
                    "nuvem": ("tcc", 100, 0), "press": ("msl", 0.01, 0), "cape": ("mucape", 1, 0)}
    for r, a, b, w in plano:
        A, B = campos[r, a], campos[r, b]
        for n, (o, k, soma) in instantaneos.items():
            s[n].append((A[o] * (1 - w) + B[o] * w) * k + soma)
        s["rajada"].append(B["10fg"] * 3.6)  # a mais forte do intervalo
        antes = A["tp"] if a else 0  # acumulado em metros desde o início da rodada
        s["chuva"].append(np.clip((B["tp"] - antes) * 1000 / (b - a), 0, None))
    s = {n: np.array(v) for n, v in s.items()}
    s["umid"] = umidade(s["temp"], s.pop("td"))
    s["rajada"] = np.maximum(s["rajada"], np.hypot(s["u"], s["v"]))
    return s


def codifica(s):
    out = {}
    for n, (k, o, a, b) in CODIFICA.items():
        v = s[n]
        if not np.isfinite(v).all() or v.min() < a or v.max() > b:
            raise SystemExit(f"{n} fora do plausível: {v.min():.1f} a {v.max():.1f}.")
        out[n] = {"b": np.clip(np.rint((v - o) / k), 0, 255).astype("uint8"), "k": k, "o": o}
    if s["nuvem"].max() <= 1:
        raise SystemExit("Nuvens em fração no lugar de porcentagem.")
    c = s["chuva"]
    if not np.isfinite(c).all() or c.max() > 200:
        raise SystemExit(f"chuva fora do plausível: {c.max():.1f} mm/h.")
    out["chuva"] = {"b": np.clip(np.rint(np.sqrt(c) * 40), 0, 255).astype("uint8"), "k": 1, "o": 0}
    out["cod"] = {"b": codigo_do_ceu(c, s["nuvem"], s["cape"]), "k": 1, "o": 0}
    for v in out.values():
        v["b"] = base64.b64encode(v["b"].tobytes()).decode()
    return out


def principal():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--saida", required=True)
    ap.add_argument("--cache", help="guarda os recortes para repetir sem baixar")
    a = ap.parse_args()
    if a.cache:
        os.makedirs(a.cache, exist_ok=True)
    agora = datetime.now(timezone.utc)
    local = (agora + BRASILIA).replace(hour=0, minute=0, second=0, microsecond=0)
    rodada = rodada_completa(agora)
    plano = planeja(local - BRASILIA, rodada)
    lista = arquivos(plano)
    print(f"Rodada {rodada:%Y-%m-%d %HZ}; {len(lista)} passos", flush=True)
    with ThreadPoolExecutor(PARALELOS) as fila:
        campos = dict(zip(lista, fila.map(lambda x: baixa(*x, a.cache), lista)))
    s = monta(plano, campos)
    for n, v in s.items():
        print(f"  {n:7} {v.min():8.1f} a {v.max():8.1f}")
    saida = {
        "fonte": "ECMWF IFS 0,25°", "rodada": f"{rodada:%Y-%m-%dT%H:%MZ}", "coleta": f"{agora + BRASILIA:%Y-%m-%dT%H:%M}",
        "inicio": f"{local:%Y-%m-%dT%H:%M}", "lon0": OESTE, "lat0": NORTE, "d": PASSO, "nx": NX, "ny": NY, "horas": HORAS,
        "vars": codifica(s)}
    os.makedirs(os.path.dirname(os.path.abspath(a.saida)), exist_ok=True)
    with open(a.saida + ".tmp", "w") as f:
        json.dump(saida, f, separators=(",", ":"), ensure_ascii=False)
    os.replace(a.saida + ".tmp", a.saida)
    print(f"{a.saida}: {os.path.getsize(a.saida) / 1e6:.2f} MB")


if __name__ == "__main__":
    sys.exit(principal())
