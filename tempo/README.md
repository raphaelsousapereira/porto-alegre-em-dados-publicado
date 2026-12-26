# Robô do mapa do tempo

`robo_noaa.py` baixa a previsão do modelo GFS 0,25° da NOAA (domínio público, sem chave) no recorte do Rio Grande do
Sul e grava `previsao.json`, o arquivo que o mapa interativo lê. O workflow `tempo.yml` roda às 02:23, 08:23, 14:23 e
20:23 de Brasília e substitui o ramo `dados-tempo`, que tem sempre um só commit.

    python -m pip install -r tempo/requirements.txt
    python -m unittest discover -s tempo/testes
    python tempo/robo_noaa.py --saida saida/previsao.json --cache cache

- São cerca de 140 arquivos de 27 KB por atualização, com pausa entre pedidos: o NOMADS bloqueia acima de 120 por minuto.
- Rodada ainda não publicada responde 403 com "Request for Future Data". Não é bloqueio; o robô usa a rodada anterior.
- Se algo falhar, nada é publicado e vale o arquivo anterior.
- `cod` (ícone do céu) é estimado por chuva, nuvens e CAPE. Não há probabilidade de chuva neste produto.
- O agendamento só vale no `main`. O GitHub desliga agendamentos de repositórios públicos após 60 dias sem atividade.
