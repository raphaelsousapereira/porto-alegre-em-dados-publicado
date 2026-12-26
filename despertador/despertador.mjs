// Despertador do mapa do tempo (Cloudflare Workers): chama os robôs do GitHub Actions no horário.
// Segredo GITHUB_TOKEN: chave restrita a este repositório, só com Actions (leitura e escrita).
const REPO = "raphaelsousapereira/porto-alegre-em-dados-publicado";
export const ROBOS = {
  "12 * * * *": "medicao.yml",
  "23 3,9,14,21 * * *": "tempo.yml",
};

export async function chama(robo, token, { busca = fetch, espera = 5000 } = {}) {
  if (!token) throw new Error("Falta o segredo GITHUB_TOKEN neste Worker.");
  let erro;
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((r) => setTimeout(r, espera));
    let r;
    try {
      r = await busca(`https://api.github.com/repos/${REPO}/actions/workflows/${robo}/dispatches`, {
        method: "POST",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Agent": "despertador-mapa-do-tempo",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        body: JSON.stringify({ ref: "main" }),
      });
    } catch (e) {
      erro = `${robo}: sem resposta do GitHub (${e.message})`;
      continue;
    }
    if (r.ok) return `${robo}: chamado`;
    erro = `${robo}: o GitHub respondeu ${r.status}`;
    if (r.status < 500 && r.status !== 429) break; // chave vencida ou sem permissão: repetir não resolve
  }
  throw new Error(erro);
}

export default {
  async scheduled(evento, env) {
    const robo = ROBOS[evento.cron];
    if (!robo) throw new Error(`Horário sem robô: ${evento.cron}`);
    console.log(await chama(robo, env.GITHUB_TOKEN));
  },
};
