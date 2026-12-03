// Demonstração ponta a ponta pelas rotas HTTP do servidor local (como um navegador faria).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
process.env.PORTA = "43171";
const { criarApp } = await import("../servidor.mjs");
const BASE = "http://localhost:43171";
let srv;
before(() => new Promise(ok => { srv = criarApp(); srv.listen(43171, "127.0.0.1", ok); }));
after(() => srv.close());

// Um "navegador" com o próprio cookie.
function navegador() {
  let sid = "";
  return async (metodo, rota, corpo, { semCabecalho } = {}) => {
    const h = { "Content-Type": "application/json", ...(semCabecalho ? {} : { "X-Piloto": "1" }), ...(sid ? { Cookie: "sid=" + sid } : {}) };
    const r = await fetch(BASE + rota, { method: metodo, headers: h, body: corpo ? JSON.stringify(corpo) : undefined });
    const ck = r.headers.get("set-cookie"); if (ck) sid = (ck.match(/sid=([^;]*)/) || [])[1] || "";
    return { status: r.status, corpo: await r.json().catch(() => null), cabecalhos: r.headers };
  };
}
const caixa = async () => (await (await fetch(BASE + "/dev/api/caixa")).json()).mensagens;
const ultimoCodigo = async (para) => (await caixa()).find(m => m.para === para)?.texto.match(/\b(\d{6})\b/)[1];
const convites = async () => (await (await fetch(BASE + "/dev/api/convites")).json());
const tokenDe = (link) => link.split("/c/")[1];

test("HTTP · cabeçalhos de segurança e página do convite", async () => {
  const [c] = await convites();
  const r = await fetch(c.link);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("referrer-policy"), "no-referrer");
  assert.match(r.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.equal(r.headers.get("cache-control"), "no-store");
});

test("HTTP · fluxo completo: convite → código → resposta → revisão → aceite → comprovante → pastor → correção", async () => {
  const [pres] = await convites(), token = tokenDe(pres.link);
  const lider = navegador(), intruso = navegador(), pastor = navegador(), suporte = navegador(), tesour = navegador();

  // Link encaminhado: o intruso abre e pede código, mas o código vai para o líder.
  assert.equal((await intruso("POST", "/api/convite/abrir", { token })).status, 200);
  assert.equal((await intruso("POST", "/api/convite/codigo", { token, email: "pessoa.encaminhada@exemplo.test" })).status, 200);
  assert.equal((await caixa()).filter(m => m.para === "pessoa.encaminhada@exemplo.test").length, 0);
  assert.equal((await intruso("GET", "/api/formulario")).status, 401);
  assert.equal((await intruso("PUT", "/api/rascunho", { texto: "invasão" })).status, 401);
  assert.equal((await intruso("POST", "/api/enviar", { aceite: true })).status, 401);
  assert.equal((await intruso("POST", "/api/convite/verificar", { token, codigo: "000000" })).status, 401);

  // O destinatário valida e entra.
  const cod = await ultimoCodigo("lider.presidencia@exemplo.test");
  assert.equal((await lider("POST", "/api/convite/verificar", { token, codigo: cod })).status, 200);
  assert.equal((await lider("PUT", "/api/rascunho", { texto: "Texto fictício v1.", prioridades: ["A fictícia"] }, { semCabecalho: true })).status, 403, "sem cabeçalho anti-CSRF");
  assert.equal((await lider("PUT", "/api/rascunho", { texto: "Texto fictício v1.", prioridades: ["A fictícia"] })).status, 200);
  assert.equal((await lider("PUT", "/api/rascunho", { texto: "x", anexos: [1] })).status, 400, "anexos desativados");
  const rev = (await lider("GET", "/api/revisao")).corpo;
  const env = await lider("POST", "/api/enviar", { conteudoHash: rev.conteudoHash, termoVersao: rev.termo.versao, aceite: true });
  assert.equal(env.status, 200);
  const p1 = env.corpo.protocolo;
  const comp = (await lider("GET", "/api/comprovante/" + p1)).corpo;
  assert.deepEqual(comp.documento.conteudo, rev.conteudo);

  // Outro departamento e suporte: sem acesso.
  const [, tes] = await convites();
  await tesour("POST", "/api/convite/codigo", { token: tokenDe(tes.link) });
  await tesour("POST", "/api/convite/verificar", { token: tokenDe(tes.link), codigo: await ultimoCodigo("lider.tesouraria@exemplo.test") });
  assert.equal((await tesour("GET", "/api/versao/" + p1)).status, 403);
  await suporte("POST", "/api/entrar", { email: "suporte@exemplo.test" });
  await suporte("POST", "/api/entrar/verificar", { email: "suporte@exemplo.test", codigo: await ultimoCodigo("suporte@exemplo.test") });
  assert.equal((await suporte("GET", "/api/versao/" + p1)).status, 403);
  assert.equal((await suporte("GET", "/api/comprovante/" + p1)).status, 403);
  assert.equal((await suporte("GET", "/api/suporte")).status, 200);

  // Pastor atribuído aceita a mesma versão.
  await pastor("POST", "/api/entrar", { email: "pastor.ficticio@exemplo.test" });
  await pastor("POST", "/api/entrar/verificar", { email: "pastor.ficticio@exemplo.test", codigo: await ultimoCodigo("pastor.ficticio@exemplo.test") });
  const v1 = (await pastor("GET", "/api/versao/" + p1)).corpo;
  assert.equal((await pastor("POST", "/api/pastor/aceitar", { protocolo: p1, conteudoHash: v1.conteudoHash, termoVersao: v1.termoVersao })).status, 200);

  // Correção → versão 2; versão 1 continua igual, com os dois aceites.
  await lider("PUT", "/api/rascunho", { texto: "Texto fictício v2 (corrigido).", prioridades: ["A fictícia"] });
  const rev2 = (await lider("GET", "/api/revisao")).corpo;
  const p2 = (await lider("POST", "/api/enviar", { conteudoHash: rev2.conteudoHash, termoVersao: rev2.termo.versao, aceite: true })).corpo.protocolo;
  const v1depois = (await pastor("GET", "/api/versao/" + p1)).corpo;
  assert.deepEqual(v1depois.conteudo, v1.conteudo);
  assert.equal(v1depois.aceites.length, 2);
  assert.equal((await pastor("GET", "/api/versao/" + p2)).corpo.aceites.length, 1);
  assert.equal((await pastor("POST", "/api/pastor/aceitar", { protocolo: p1, conteudoHash: v1.conteudoHash, termoVersao: v1.termoVersao })).status, 409);

  // Sair encerra a sessão no servidor.
  await lider("POST", "/api/sair");
  assert.equal((await lider("GET", "/api/formulario")).status, 401);
});
