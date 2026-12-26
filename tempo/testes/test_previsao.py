"""Regras do robô, sem internet: python -m unittest discover -s tempo/testes"""
import base64
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import robo_previsao as r  # noqa: E402

DIA = datetime(2026, 12, 26, 3, tzinfo=timezone.utc)  # meia-noite em Brasília


class Plano(unittest.TestCase):
    def test_todas_as_rodadas_cobrem_168_horas(self):
        for rod in (0, 6, 12, 18, 24):
            rodada = DIA.replace(hour=0) + timedelta(hours=rod)
            plano = r.planeja(DIA, rodada)
            baixar = set(r.arquivos(plano))
            self.assertEqual(len(plano), 168)
            self.assertLess(len(baixar), 70)
            for h, (x, a, b, w) in enumerate(plano):
                self.assertAlmostEqual((x - DIA).total_seconds() / 3600 + a + (b - a) * w, h)
                self.assertTrue(0 < w <= 1 and x <= rodada and b <= r.alcance(x))
                self.assertLessEqual({(x, a), (x, b)}, baixar)

    def test_intervalos(self):
        self.assertEqual([r.intervalo(p) for p in (1, 3, 4, 144, 145, 150, 151)],
                         [(0, 3), (0, 3), (3, 6), (141, 144), (144, 150), (144, 150), (150, 156)])


class Montagem(unittest.TestCase):
    def test_interpola_e_conserva_a_chuva(self):
        plano = r.planeja(DIA, DIA.replace(hour=6))
        campos = {}
        for x, p in r.arquivos(plano):
            quando = (x - DIA).total_seconds() / 3600 + p
            c = {n: np.zeros((1, 1)) for n in ("10u", "10v", "tcc", "mucape")}
            c.update({"2t": np.full((1, 1), 273.15 + quando / 10), "2d": np.full((1, 1), 273.15 + quando / 10),
                      "msl": np.full((1, 1), 101300.0)})
            if p:
                c.update({"tp": np.full((1, 1), p / 1000), "10fg": np.full((1, 1), 10.0)})
            campos[x, p] = c
        s = r.monta(plano, campos)
        self.assertTrue(np.allclose(s["chuva"], 1))
        self.assertTrue(np.allclose(s["temp"][:, 0, 0], np.arange(168) / 10))
        self.assertTrue(np.allclose(s["umid"], 100))
        self.assertTrue(np.allclose(s["rajada"], 36))

    def test_umidade(self):
        self.assertAlmostEqual(float(r.umidade(np.array(30.0), np.array(20.0))), 55.1, delta=0.3)

    def test_rajada_muda_de_nome_no_passo_93(self):
        nomes = [n if n != "10fg" else "10fg3" for n in r.PARAMS]
        ix = "\n".join('{"levtype":"sfc","param":"%s","_offset":1,"_length":9}' % n for n in nomes)
        self.assertEqual(set(r.trechos(ix.encode(), 93)), set(r.PARAMS))

    def test_indice_incompleto_para_o_robo(self):
        linha = b'{"levtype":"sfc","param":"2t","_offset":0,"_length":9}'
        with self.assertRaises(SystemExit):
            r.trechos(linha, 3)


class Codificacao(unittest.TestCase):
    def campo(self, **troca):
        s = {n: np.full((2, 3), (a + b) / 2) for n, (_, _, a, b) in r.CODIFICA.items()}
        s.update(temp=np.full((2, 3), 21.5), chuva=np.full((2, 3), 4.0), cape=np.zeros((2, 3)))
        s.update(troca)
        return s

    def test_ida_e_volta(self):
        c = r.codifica(self.campo())
        b = np.frombuffer(base64.b64decode(c["temp"]["b"]), "uint8")
        self.assertTrue(np.allclose(b * c["temp"]["k"] + c["temp"]["o"], 21.5))
        self.assertTrue(np.allclose((np.frombuffer(base64.b64decode(c["chuva"]["b"]), "uint8") / 40) ** 2, 4))

    def test_valor_absurdo_ou_ausente_para_o_robo(self):
        for v in (99.0, float("nan")):
            with self.assertRaises(SystemExit):
                r.codifica(self.campo(temp=np.full((2, 3), v)))

    def test_ceu(self):
        casos = [(5, 100, 1600, 95), (5, 100, 0, 65), (1, 90, 0, 61), (.2, 90, 2000, 51), (0, 90, 3000, 3), (0, 50, 0, 2), (0, 20, 0, 1), (0, 0, 0, 0)]
        c, n, k, esperado = (np.array(x) for x in zip(*casos))
        self.assertEqual(r.codigo_do_ceu(c, n, k).tolist(), esperado.tolist())


class Rodada(unittest.TestCase):
    def test_espera_a_rodada_ficar_completa(self):
        feitos = []

        def pede(url):
            feitos.append(url)
            if "/12z/" in url:
                raise r.AindaNao(url)
        original, r.pede = r.pede, pede
        try:
            rod = r.rodada_completa(DIA.replace(hour=18))
        finally:
            r.pede = original
        self.assertEqual(rod, DIA.replace(hour=6))
        self.assertTrue(feitos[0].endswith("120000-240h-oper-fc.index") and feitos[1].endswith("060000-144h-oper-fc.index"))


if __name__ == "__main__":
    unittest.main()
