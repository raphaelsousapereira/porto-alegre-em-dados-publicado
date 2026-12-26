// node --test despertador/teste.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import despertador, { chama, ROBOS } from "./despertador.mjs";

const falsa = (...status) => {
  const pedidos = [];
  const busca = async (url, op) => {
    pedidos.push({ url, op });
    const s = status[Math.min(pedidos.length, status.length) - 1];
    if (s === 0) throw new Error("rede");
    return { ok: s < 300, status: s };
  };
  return { pedidos, busca, espera: 0 };
};

test("os horários são os mesmos dos workflows, que aceitam chamada externa", () => {
  for (const [cron, robo] of Object.entries(ROBOS)) {
    const w = readFileSync(new URL(`../.github/workflows/${robo}`, import.meta.url), "utf8");
    assert.ok(w.includes(`cron: "${cron}"`), robo);
    assert.match(w, /^  workflow_dispatch:/m);
  }
});
test("chama o robô no main com a chave", async () => {
  const f = falsa(204);
  await chama("medicao.yml", "x", f);
  assert.equal(f.pedidos.length, 1);
  assert.match(f.pedidos[0].url, /workflows\/medicao\.yml\/dispatches$/);
  assert.equal(f.pedidos[0].op.headers.Authorization, "Bearer x");
  assert.equal(f.pedidos[0].op.body, '{"ref":"main"}');
});
test("repete em falha passageira, desiste com chave recusada", async () => {
  const a = falsa(0, 503, 204);
  await chama("tempo.yml", "x", a);
  assert.equal(a.pedidos.length, 3);
  const b = falsa(401);
  await assert.rejects(chama("tempo.yml", "segredo", b), (e) => /401/.test(e.message) && !/segredo/.test(e.message));
  assert.equal(b.pedidos.length, 1);
  const c = falsa(500);
  await assert.rejects(chama("tempo.yml", "x", c), /500/);
  assert.equal(c.pedidos.length, 3);
});
test("sem chave ou com horário desconhecido, falha de forma visível", async () => {
  await assert.rejects(despertador.scheduled({ cron: "12 * * * *" }, {}), /GITHUB_TOKEN/);
  await assert.rejects(despertador.scheduled({ cron: "0 0 * * *" }, { GITHUB_TOKEN: "x" }), /Horário/);
});
