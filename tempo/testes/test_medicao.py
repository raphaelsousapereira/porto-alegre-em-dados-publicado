import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import robo_medicao as m  # noqa: E402

AGORA = datetime(2026, 12, 26, 14, 40, tzinfo=timezone.utc)


def b(hora, minuto, t, cod="SBPA", tipo="METAR"):
    q = datetime(2026, 12, 26, hora, minuto, tzinfo=timezone.utc)
    return {"icaoId": cod, "temp": t, "obsTime": int(q.timestamp()), "lat": -30, "lon": -51.2, "rawOb": f"{tipo} {cod}"}


class Medicao(unittest.TestCase):
    def horas(self, *bs):
        return m.monta(bs, AGORA)["estacoes"].get("SBPA", {}).get("h", {})

    def test_hora_de_brasilia(self):
        self.assertEqual(self.horas(b(14, 0, 26)), {"2026-12-26T11:00": 26})

    def test_boletim_especial_e_minuto_quebrado_ficam_fora(self):
        self.assertEqual(self.horas(b(13, 10, 24, tipo="SPECI"), b(13, 28, 25)), {})

    def test_escolhe_o_mais_perto_da_hora_cheia(self):
        self.assertEqual(self.horas(b(12, 55, 30), b(13, 0, 28), b(13, 6, 27)), {"2026-12-26T10:00": 28})

    def test_valor_absurdo_ausente_ou_estacao_desconhecida(self):
        self.assertEqual(m.monta([b(14, 0, 90), b(14, 0, None), b(14, 0, 20, "SBGR")], AGORA)["estacoes"], {})


if __name__ == "__main__":
    unittest.main()
