# Robôs do mapa do tempo

| Robô | O que grava | Quando (Brasília) | Ramo |
|---|---|---|---|
| `robo_previsao.py` | `previsao.json`: modelo IFS do ECMWF, 168 horas, recorte do RS | 00:23, 06:23, 11:23 e 18:23 | `dados-tempo` |
| `robo_medicao.py` | `medicao.json`: temperatura medida em aeroportos gaúchos (METAR) | de hora em hora, aos 12 minutos | `dados-medicao` |

Cada ramo de dados tem sempre um só commit, substituído a cada execução.

    python -m pip install -r tempo/requirements.txt
    python -m unittest discover -s tempo/testes
    python tempo/robo_previsao.py --saida saida/previsao.json --cache cache
    python tempo/robo_medicao.py --saida saida/medicao.json

## O mapa

`mapa/mapa.js` desenha o mapa numa `<div id="pandora-mapa-tempo">` (atributos no topo do arquivo), com `geo.json` (malha e
população do IBGE, Natural Earth) e `relevo.jpg` (Mapzen Terrain Tiles). A página do WordPress carrega os três pelo
jsDelivr, presos a um commit, com `integrity`; mudou o mapa, troque o commit e o `integrity` na página. Previsão e medições
vêm dos ramos de dados. O mapa abre em Porto Alegre e segue o evento `pandora:regiao` do PANDORA GPS para cidades gaúchas.
Previsão com mais de 48 horas não é mostrada.

## Notas

- **Licença:** ECMWF, dados abertos, CC BY 4.0. Uso comercial permitido; é obrigatório citar a fonte e dizer que os dados
  foram modificados (recorte e interpolação).
- **Por que não a NOAA:** em 48 medições de 4 aeroportos (23 a 26/12/2026), o GFS errou 4,8 °C em média e o ECMWF, 3,3 °C.
- O ECMWF publica de 3 em 3 horas até 144 e de 6 em 6 depois. A rajada muda de nome (`10fg` / `10fg3`) entre 93 e 144.
- `cod` (ícone do céu) é estimado por chuva, nuvens e CAPE. Não há probabilidade de chuva.
- Se algo falhar, nada é publicado e vale o arquivo anterior.
- O agendamento só vale no `main`. O GitHub desliga agendamentos de repositórios públicos após 60 dias sem atividade.
