// O mesmo fluxo, agora pelo adaptador da AWS Lambda (com persistência simulando o DynamoDB e senha do ambiente).
import { test } from "node:test";
import assert from "node:assert/strict";
import { criarHandler, persistenciaMemoria } from "../lambda.mjs";
import { sha256 } from "../nucleo/cripto.mjs";

const SENHA = "senha-de-teste-123";
const pers = persistenciaMemoria();
const handler = criarHandler({ persistencia: pers, senhaHash: sha256(SENHA) });
const HOST = "abc.lambda-url.sa-east-1.on.aws";
function navegador({ senha = SENHA } = {}) {
  let cookie = "";
  return async (metodo, rota, corpo) => {
    const [rawPath, rawQueryString = ""] = rota.split("?");
    const r = await handler({
      rawPath, rawQueryString, body: corpo ? JSON.stringify(corpo) : undefined, isBase64Encoded: false,
      headers: { host: HOST, "x-piloto": "1", origin: "https://" + HOST, authorization: "Basic " + Buffer.from("piloto:" + senha).toString("base64") },
      cookies: cookie ? [cookie] : [], requestContext: { http: { method: metodo, sourceIp: "1.2.3.4" } },
    });
    for (const c of r.cookies || []) cookie = c.split(";")[0];
    let j = null; try { j = JSON.parse(r.body); } catch {}
    return { status: r.statusCode, corpo: j, r };
  };
}

test("Lambda · sem senha do ambiente não abre nada", async () => {
  const r = await navegador({ senha: "errada" })("GET", "/painel");
  assert.equal(r.status, 401);
  assert.match(r.r.headers["WWW-Authenticate"], /Basic/);
});

test("Lambda · fluxo completo com estado persistido entre pedidos", async () => {
  const dev = navegador(), lider = navegador(), intruso = navegador(), pastor = navegador();
  const conv = (await dev("GET", "/dev/api/convites")).corpo;
  assert.equal(conv.length, 2);
  assert.ok(conv[0].link.startsWith("https://" + HOST + "/c/"));
  assert.deepEqual((await dev("GET", "/dev/api/convites")).corpo, conv, "convites e semente criados uma vez só");
  const token = conv[0].link.split("/c/")[1];
  await intruso("POST", "/api/convite/codigo", { token });
  assert.equal((await intruso("GET", "/api/formulario")).status, 401);
  const caixa = async (para) => (await dev("GET", "/dev/api/caixa")).corpo.mensagens.find(m => m.para === para).texto.match(/\b(\d{6})\b/)[1];
  const v = await lider("POST", "/api/convite/verificar", { token, codigo: await caixa("lider.presidencia@exemplo.test") });
  assert.equal(v.status, 200);
  assert.match(v.r.cookies[0], /HttpOnly; SameSite=Strict; Path=\/; Max-Age=7200; Secure/);
  await lider("PUT", "/api/rascunho", { texto: "Texto fictício pela Lambda.", prioridades: [] });
  const rev = (await lider("GET", "/api/revisao")).corpo;
  const env = await lider("POST", "/api/enviar", { conteudoHash: rev.conteudoHash, termoVersao: rev.termo.versao, aceite: true });
  assert.equal(env.status, 200);
  await pastor("POST", "/api/entrar", { email: "pastor.ficticio@exemplo.test" });
  await pastor("POST", "/api/entrar/verificar", { email: "pastor.ficticio@exemplo.test", codigo: await caixa("pastor.ficticio@exemplo.test") });
  const ver = (await pastor("GET", "/api/versao/" + env.corpo.protocolo)).corpo;
  assert.equal(ver.conteudo.texto, "Texto fictício pela Lambda.");
  // Tentativa de sobrescrever registro imutável no "banco" é recusada como conflito.
  await assert.rejects(pers.aplicar([{ tipo: "inserir", c: "versoes", chave: env.corpo.protocolo, valor: {} }]), e => e.conflito);
});
