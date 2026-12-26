"""Regras do robô, sem internet: python -m unittest discover -s tempo/testes"""
import base64
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import robo_noaa as r  # noqa: E402

DIA = datetime(2026, 12, 26, 3, tzinfo=timezone.utc)  # meia-noite em Brasília


class Plano(unittest.TestCase):
    def test_todas_as_rodadas_cobrem_168_horas(self):
        for rod in (0, 6, 12, 18, 24):
            rodada = DIA.replace(hour=0) + timedelta(hours=rod)
            plano = r.planeja(DIA, rodada)
            baixar = set(r.arquivos(plano))
            self.assertEqual(len(plano), 168)
            self.assertLess(len(baixar), 170)
            for h, item in enumerate(plano):
                self.assertAlmostEqual(sum(w for *_, w in item), 1)
                quando = sum((x - DIA).total_seconds() / 3600 * w + p * w for x, p, w in item)
                self.assertAlmostEqual(quando, h)
                for x, p, _ in item:
                    self.assertTrue(r.passo_valido(p) and p >= 1 and x <= rodada)
                    self.assertIn((x, p), baixar)
                    if r.anterior(p) > r.balde(p):
                        self.assertIn((x, r.anterior(p)), baixar)

    def test_balde_e_passos(self):
        self.assertEqual([r.balde(p) for p in (1, 6, 7, 12, 120, 123, 126, 129)], [0, 0, 6, 6, 114, 120, 120, 126])
        self.assertFalse(r.passo_valido(121))
        self.assertTrue(r.passo_valido(123))


class Chuva(unittest.TestCase):
    def test_acumulado_vira_taxa(self):
        tp = {5: np.array([3.0]), 6: np.array([5.0]), 7: np.array([1.0]), 123: np.array([6.0]), 126: np.array([9.0])}
        for p, mm in ((6, 2), (7, 1), (123, 2), (126, 1)):
            self.assertEqual(r.chuva_por_hora(tp, p)[0], mm)

    def test_arredondamento_nao_gera_chuva_negativa(self):
        self.assertEqual(r.chuva_por_hora({2: np.array([1.0]), 3: np.array([0.9])}, 3)[0], 0)

    def test_total_de_tres_horas_se_conserva(self):
        rodada = DIA.replace(hour=0)
        plano = r.planeja(DIA, rodada)
        campos = {}
        for x, p in r.arquivos(plano):
            c = {n: np.zeros((1, 1)) for n in ("10u", "10v", "gust", "2r", "tcc", "cape")}
            c.update({"2t": np.full((1, 1), 273.15 + p), "prmsl": np.full((1, 1), 101300.0),
                      "tp": np.full((1, 1), float(p - r.balde(p)))})
            campos[x, p] = c
        s = r.monta(plano, campos)
        self.assertTrue(np.allclose(s["chuva"], 1))
        self.assertTrue(np.allclose(s["temp"][:, 0, 0], np.arange(168) + 3))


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
        casos = [(5, 100, 900, 95), (5, 100, 0, 65), (1, 90, 0, 61), (.2, 90, 2000, 51), (0, 90, 3000, 3), (0, 50, 0, 2), (0, 20, 0, 1), (0, 0, 0, 0)]
        c, n, k, esperado = (np.array(x) for x in zip(*casos))
        self.assertEqual(r.codigo_do_ceu(c, n, k).tolist(), esperado.tolist())


class Rodada(unittest.TestCase):
    def test_espera_a_noaa_publicar(self):
        feitos = []

        def pede(url):
            feitos.append(url)
            if "t12z" in url:
                raise r.AindaNao(url)
        original, pausa, r.pede, r.PAUSA = r.pede, r.PAUSA, pede, 0
        try:
            rod = r.rodada_completa(DIA.replace(hour=17), DIA)
        finally:
            r.pede, r.PAUSA = original, pausa
        self.assertEqual(rod, DIA.replace(hour=6))
        self.assertEqual(len(feitos), 2)
        self.assertTrue(feitos[1].endswith("f165.idx"))


if __name__ == "__main__":
    unittest.main()
