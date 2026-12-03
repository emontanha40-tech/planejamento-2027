// Adaptador AWS Lambda (URL de função) do piloto.
// A cada pedido: carrega o estado do DynamoDB, executa as mesmas regras do núcleo e grava as mudanças
// numa transação atômica. Registros imutáveis só entram se ainda não existirem (condição no banco).
import { criarArmazenamento } from "./nucleo/armazenamento.mjs";
import { montarPiloto } from "./nucleo/semente.mjs";
import { criarTratador, portaoDeSenha } from "./app.mjs";

export function criarHandler({ persistencia, senhaHash }) {
  const tratar = criarTratador({ senhaHash });
  return async (event) => {
    const h = Object.fromEntries(Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
    if (event.cookies && event.cookies.length) h.cookie = event.cookies.join("; ");
    const base = `https://${h["x-forwarded-host"] || h.host}`;
    const corpo = event.body ? (event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body) : "";
    const req = {
      metodo: event.requestContext?.http?.method || "GET",
      caminho: (event.rawPath || "/") + (event.rawQueryString ? "?" + event.rawQueryString : ""),
      cabecalhos: h, corpo, ip: event.requestContext?.http?.sourceIp || "?", base,
    };
    const barrado = portaoDeSenha(h, senhaHash);   // antes de tocar no banco
    if (barrado) return { statusCode: barrado.status, headers: barrado.cabecalhos, body: barrado.corpo };
    for (let tentativa = 0; tentativa < 4; tentativa++) {
      const ops = [];
      const arm = criarArmazenamento({ inicial: await persistencia.carregar(), aoGravar: (op) => ops.push(op) });
      const p = montarPiloto({ arm, urlBase: base });
      const r = tratar(req, p);
      try { await persistencia.aplicar(ops); }
      catch (e) { if (e.conflito) continue; console.error(e); return { statusCode: 500, body: '{"erro":"Erro ao gravar."}' }; }
      return { statusCode: r.status, headers: r.cabecalhos, cookies: r.cookies, body: r.corpo };
    }
    return { statusCode: 409, headers: { "Content-Type": "application/json" }, body: '{"erro":"Muitos acessos ao mesmo tempo. Tente de novo."}' };
  };
}

/** Persistência em memória com a MESMA semântica da do DynamoDB (para testes). */
export function persistenciaMemoria() {
  const dados = {};
  return {
    dados,
    async carregar() { return structuredClone(dados); },
    async aplicar(ops) {
      const fin = consolidar(ops);
      for (const o of fin) if (o.tipo === "inserir" && dados[o.c]?.[o.chave] !== undefined) { const e = new Error("conflito"); e.conflito = true; throw e; }
      for (const o of fin) { dados[o.c] ??= {}; if (o.tipo === "apagar") delete dados[o.c][o.chave]; else dados[o.c][o.chave] = structuredClone(o.valor); }
    },
  };
}

/** Várias mudanças na mesma chave viram uma só (a última); inserções imutáveis mantêm a condição. */
export function consolidar(ops) {
  const m = new Map();
  for (const o of ops) { const k = o.c + "\u0000" + o.chave, ant = m.get(k); m.set(k, ant && ant.tipo === "inserir" ? ant : o); }
  return [...m.values()];
}
