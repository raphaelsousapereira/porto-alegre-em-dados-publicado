#!/usr/bin/env python3
"""Baixa a previsão do modelo GFS (NOAA, domínio público) para o RS e grava o arquivo lido pelo mapa do tempo.

Uso: python tempo/robo_noaa.py --saida saida/previsao.json [--cache pasta]

São 168 horas a partir da meia-noite de hoje em Brasília. Cada hora vem da rodada mais recente que a cobre; as horas
que já passaram vêm das rodadas anteriores. Da hora 121 em diante o GFS é de 3 em 3 horas e o robô interpola.
Se faltar dado ou um valor sair do plausível, termina com erro e não grava nada: vale o arquivo anterior.
"""
import argparse
import base64
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

BRASILIA = timedelta(hours=-3)
HORAS = 168
PASSO = 0.25
NORTE, SUL, OESTE, LESTE = -26.0, -34.5, -58.5, -48.5
NX = round((LESTE - OESTE) / PASSO) + 1
NY = round((NORTE - SUL) / PASSO) + 1
FILTRO = "https://nomads.ncep.noaa.gov/cgi-bin/filter_gfs_0p25.pl"
PRODUTO = "https://nomads.ncep.noaa.gov/pub/data/nccf/com/gfs/prod"
PAUSA = 0.7  # o NOMADS bloqueia quem passa de 120 pedidos por minuto
VARS = ("TMP", "UGRD", "VGRD", "GUST", "APCP", "TCDC", "RH", "PRMSL", "CAPE")
NIVEIS = ("2_m_above_ground", "10_m_above_ground", "surface", "mean_sea_level", "entire_atmosphere")
# nome no arquivo: (k, o, mínimo e máximo plausíveis); valor = byte * k + o. A chuva usa (byte / 40) ** 2.
CODIFICA = {
    "temp": (0.25, -10, -25, 50), "u": (1, -128, -200, 200), "v": (1, -128, -200, 200), "rajada": (0.6, 0, 0, 300),
    "nuvem": (0.5, 0, 0, 100.5), "umid": (0.5, 0, 0, 100.5), "press": (0.25, 980, 940, 1060),
}


def passo_valido(p):
    """Horas à frente publicadas: de hora em hora até 120, depois de 3 em 3."""
    return p >= 0 and (p <= 120 or p % 3 == 0)


def balde(p):
    """Início do acumulado de chuva do passo p: o GFS zera a cada 6 horas."""
    return 6 * ((p - 1) // 6)


def anterior(p):
    return p - 1 if p <= 120 else p - 3


def planeja(inicio, rodada):
    """Para cada hora, [(rodada, passo, peso)] com lead de 1 h ou mais (o passo 0 não tem chuva)."""
    plano = []
    for h in range(HORAS):
        alvo, r = inicio + timedelta(hours=h), rodada
        while alvo - r < timedelta(hours=1):
            r -= timedelta(hours=6)
        p = int((alvo - r).total_seconds() // 3600)
        if passo_valido(p):
            plano.append([(r, p, 1.0)])
        else:
            a = p - p % 3
            f = (p - a) / 3
            plano.append([(r, a, 1 - f), (r, a + 3, f)])
    return plano


def arquivos(plano):
    """Pares (rodada, passo) a baixar, com o passo anterior quando a chuva precisa dele e o fim do bloco de 3 h."""
    s = {(r, p) for item in plano for r, p, _ in item}
    return sorted(s | {(r, anterior(p)) for r, p in s if anterior(p) > balde(p)})


def chuva_por_hora(tp, p):
    """mm/h no intervalo que termina no passo p. tp: {passo: acumulado desde balde(passo)}."""
    a = anterior(p)
    base = tp[a] if a > balde(p) else 0
    return (tp[p] - base).clip(min=0) / (p - a)


def codigo_do_ceu(chuva, nuvem, cape):
    """Código WMO aproximado. Trovoada é estimativa: chuva com ar instável (CAPE), não descarga observada."""
    import numpy as np
    return np.select(
        [(chuva >= 0.5) & (cape >= 800), chuva >= 4, chuva >= 0.5, chuva >= 0.1, nuvem >= 85, nuvem >= 45, nuvem >= 15],
        [95, 65, 61, 51, 3, 2, 1], 0).astype("uint8")


class AindaNao(Exception):
    """A rodada ainda não foi publicada."""


def pede(url, tentativas=4):
    for n in range(tentativas):
        try:
            q = urllib.request.Request(url, headers={"User-Agent": "mapa-do-tempo/1.0"})
            with urllib.request.urlopen(q, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404 or (e.code == 403 and b"future data" in e.read().lower()):
                raise AindaNao(url)
            if e.code in (403, 429):  # limite do serviço: parar, não insistir
                raise SystemExit(f"A NOAA recusou o pedido ({e.code}). O arquivo anterior continua valendo.")
            if n == tentativas - 1:
                raise
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if n == tentativas - 1:
                raise
        time.sleep(5 * (n + 1))


def rodada_completa(agora, inicio):
    """A rodada mais nova que já publicou a última hora necessária."""
    r = agora - timedelta(hours=4)  # antes disso a NOAA ainda não terminou de publicar
    r = r.replace(hour=r.hour // 6 * 6, minute=0, second=0, microsecond=0)
    for _ in range(6):
        ultimo = int((inicio + timedelta(hours=HORAS - 1) - r).total_seconds() // 3600)
        ultimo += -ultimo % 3
        try:
            pede(f"{PRODUTO}/gfs.{r:%Y%m%d}/{r:%H}/atmos/gfs.t{r:%H}z.pgrb2.0p25.f{ultimo:03d}.idx")
            return r
        except AindaNao:
            pass
        r -= timedelta(hours=6)
        time.sleep(PAUSA)
    raise SystemExit("Nenhuma rodada completa do GFS nas últimas 36 horas.")


def baixa(r, p, cache):
    nome = f"gfs.{r:%Y%m%d%H}.f{p:03d}.grb"
    caminho = os.path.join(cache, nome) if cache else None
    if caminho and os.path.exists(caminho):
        with open(caminho, "rb") as f:
            return f.read()
    q = {"dir": f"/gfs.{r:%Y%m%d}/{r:%H}/atmos", "file": f"gfs.t{r:%H}z.pgrb2.0p25.f{p:03d}", "subregion": "",
         "toplat": NORTE, "bottomlat": SUL, "leftlon": OESTE + 360, "rightlon": LESTE + 360}
    q.update({f"var_{v}": "on" for v in VARS})
    q.update({f"lev_{n}": "on" for n in NIVEIS})
    dado = pede(FILTRO + "?" + urllib.parse.urlencode(q))
    if dado[:4] != b"GRIB" or dado[-4:] != b"7777":
        raise SystemExit(f"{nome}: resposta que não é GRIB completo.")
    if caminho:
        with open(caminho, "wb") as f:
            f.write(dado)
    time.sleep(PAUSA)
    return dado


def le(dado, p):
    """Campos de um arquivo, em linhas de norte a sul e colunas de oeste a leste."""
    import eccodes as ec
    c, pos = {}, 0
    while pos < len(dado):
        g = ec.codes_new_from_message(dado[pos:])
        try:
            pos += ec.codes_get(g, "totalLength")
            nome, tipo = ec.codes_get(g, "shortName"), ec.codes_get(g, "stepType")
            if nome == "tp":
                if ec.codes_get(g, "startStep") != balde(p):
                    continue
            elif nome not in ("2t", "10u", "10v", "gust", "2r", "tcc", "prmsl", "cape") or tipo != "instant":
                continue
            if (ec.codes_get(g, "Ni"), ec.codes_get(g, "Nj")) != (NX, NY):
                raise SystemExit("Grade diferente da esperada.")
            v = ec.codes_get_values(g).reshape(NY, NX)
            if ec.codes_get(g, "jScansPositively"):
                v = v[::-1]
            c[nome] = v
        finally:
            ec.codes_release(g)
    falta = {"2t", "10u", "10v", "gust", "2r", "tcc", "prmsl", "cape"} - set(c)
    if p > 0 and "tp" not in c:
        falta.add("tp")
    if falta:
        raise SystemExit(f"Passo {p}: faltam {sorted(falta)}.")
    return c


def monta(plano, campos):
    import numpy as np
    tp = {}
    for (r, p), c in campos.items():
        if "tp" in c:
            tp.setdefault(r, {})[p] = c["tp"]

    def mistura(item, f):
        return sum(f(campos[r, p]) * w for r, p, w in item)
    s = {n: [] for n in ("temp", "chuva", "u", "v", "rajada", "nuvem", "umid", "press", "cape")}
    for item in plano:
        s["temp"].append(mistura(item, lambda c: c["2t"] - 273.15))
        s["u"].append(mistura(item, lambda c: c["10u"] * 3.6))
        s["v"].append(mistura(item, lambda c: c["10v"] * 3.6))
        s["rajada"].append(mistura(item, lambda c: c["gust"] * 3.6))
        s["nuvem"].append(mistura(item, lambda c: c["tcc"]))
        s["umid"].append(mistura(item, lambda c: c["2r"]))
        s["press"].append(mistura(item, lambda c: c["prmsl"] / 100))
        s["cape"].append(mistura(item, lambda c: c["cape"]))
        r, p, _ = item[-1]  # o bloco de 3 horas tem uma só média de chuva: repetir conserva o total
        s["chuva"].append(chuva_por_hora(tp[r], p))
    s = {n: np.array(v) for n, v in s.items()}
    s["rajada"] = np.maximum(s["rajada"], np.hypot(s["u"], s["v"]))
    return s


def codifica(s):
    import numpy as np
    out = {}
    for n, (k, o, a, b) in CODIFICA.items():
        v = s[n]
        if not np.isfinite(v).all() or v.min() < a or v.max() > b:
            raise SystemExit(f"{n} fora do plausível: {v.min():.1f} a {v.max():.1f}.")
        out[n] = {"b": np.clip(np.rint((v - o) / k), 0, 255).astype("uint8"), "k": k, "o": o}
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
    ap.add_argument("--cache", help="guarda os arquivos da NOAA para repetir sem baixar")
    a = ap.parse_args()
    if a.cache:
        os.makedirs(a.cache, exist_ok=True)
    agora = datetime.now(timezone.utc)
    local = (agora + BRASILIA).replace(hour=0, minute=0, second=0, microsecond=0)
    inicio = local - BRASILIA
    rodada = rodada_completa(agora, inicio)
    plano = planeja(inicio, rodada)
    lista = arquivos(plano)
    print(f"Rodada {rodada:%Y-%m-%d %HZ}; {len(lista)} arquivos", flush=True)
    campos = {(r, p): le(baixa(r, p, a.cache), p) for r, p in lista}
    s = monta(plano, campos)
    for n, v in s.items():
        print(f"  {n:7} {v.min():8.1f} a {v.max():8.1f}")
    saida = {
        "fonte": "NOAA GFS 0,25°", "rodada": f"{rodada:%Y-%m-%dT%H:%MZ}", "coleta": f"{agora + BRASILIA:%Y-%m-%dT%H:%M}",
        "inicio": f"{local:%Y-%m-%dT%H:%M}", "lon0": OESTE, "lat0": NORTE, "d": PASSO, "nx": NX, "ny": NY, "horas": HORAS,
        "vars": codifica(s)}
    os.makedirs(os.path.dirname(os.path.abspath(a.saida)), exist_ok=True)
    with open(a.saida + ".tmp", "w") as f:
        json.dump(saida, f, separators=(",", ":"), ensure_ascii=False)
    os.replace(a.saida + ".tmp", a.saida)
    print(f"{a.saida}: {os.path.getsize(a.saida) / 1e6:.2f} MB")


if __name__ == "__main__":
    sys.exit(principal())
