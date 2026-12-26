# Despertador do mapa do tempo

O agendador do GitHub pode atrasar ou pular horários. Este Worker do Cloudflare (`despertador-mapa-do-tempo`) chama os
mesmos robôs, `medicao.yml` e `tempo.yml`, nos mesmos horários (UTC). O agendamento do GitHub continua como reserva.

- Teste: `node --test despertador/teste.mjs`.
- Segredo `GITHUB_TOKEN`, gravado só no painel do Cloudflare: chave *fine-grained* restrita a este repositório, com
  **Actions: Read and write**. Quando vencer, as chamadas falham com 401 nos registros do Worker.
- Mudou um horário no workflow? Mude também em `despertador.mjs` e nos *Cron Triggers* do Worker.
