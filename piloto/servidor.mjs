// Servidor LOCAL do piloto (Etapa 1). Escuta só em 127.0.0.1 — não é deploy.
// Uso: npm run piloto   →   http://localhost:4317
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { montarPiloto, CONTAS } from "./nucleo/semente.mjs";
import { ErroAcesso } from "./nucleo/servico.mjs";
import { bloqueiosDeProducao } from "./nucleo/config.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORTA = Number(process.env.PORTA || 4317);
const BASE = `http://localhost:${PORTA}`;

export function criarApp() {
  const p = montarPiloto({ urlBase: BASE });
  if (process.argv.includes("--producao")) {
    console.error("\nPRODUÇÃO BLOQUEADA. Pendências:\n- " + bloqueiosDeProducao(p.cfg).join("\n- ") + "\n");
    process.exit(2);
  }
  const convites = [
    { para: CONTAS.liderPresidencia, departamento: "Presidência", ...p.servico.criarConvite({ departamentoId: "presidencia", email: CONTAS.liderPresidencia }) },
    { para: CONTAS.liderTesouraria, departamento: "Tesouraria (fictícia)", ...p.servico.criarConvite({ departamentoId: "tesouraria", email: CONTAS.liderTesouraria }) },
  ].map(({ token, conviteId, ...c }) => c);

  // Limite simples por IP (além dos limites por convite do núcleo).
  const porIp = new Map();
  const limiteIp = (ip) => {
    const t = Date.now(), l = (porIp.get(ip) || []).filter(x => x > t - 60_000);
    l.push(t); porIp.set(ip, l); return l.length <= 120;
  };

  const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
  const cabecalhos = {
    "Content-Security-Policy": CSP, "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY", "Cache-Control": "no-store", "Permissions-Policy": "microphone=(), camera=(), geolocation=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
  const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml" };

  const json = (res, status, obj, extra = {}) => { res.writeHead(status, { ...cabecalhos, "Content-Type": "application/json; charset=utf-8", ...extra }); res.end(JSON.stringify(obj)); };
  const arquivo = (res, nome) => {
    const f = path.join(DIR, "web", nome);
    if (!f.startsWith(path.join(DIR, "web")) || !fs.existsSync(f)) { res.writeHead(404, cabecalhos); return res.end("Não encontrado"); }
    res.writeHead(200, { ...cabecalhos, "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" }); res.end(fs.readFileSync(f));
  };
  const cookie = (req) => Object.fromEntries((req.headers.cookie || "").split(";").map(c => c.trim().split("=")).filter(x => x[0]));
  const lerCorpo = (req) => new Promise((ok, erro) => {
    let t = ""; req.on("data", d => { t += d; if (t.length > 20_000) { erro(new ErroAcesso(413, "Envio grande demais.", "grande")); req.destroy(); } });
    req.on("end", () => { try { ok(t ? JSON.parse(t) : {}); } catch { erro(new ErroAcesso(400, "JSON inválido.", "invalido")); } });
  });
  const setSessao = (id) => ({ "Set-Cookie": `sid=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=7200` });
  const limpar = { "Set-Cookie": "sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0" };

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, BASE), r = url.pathname, m = req.method;
    const ip = req.socket.remoteAddress || "?";
    try {
      if (!limiteIp(ip)) throw new ErroAcesso(429, "Muitas requisições.", "limite_ip");
      // ---- Páginas ----
      if (m === "GET" && (r === "/" || r === "/painel")) return arquivo(res, "painel.html");
      if (m === "GET" && (r === "/c" || /^\/c\/[A-Za-z0-9_-]+$/.test(r))) return arquivo(res, "lider.html");
      if (m === "GET" && r === "/dev/caixa") return arquivo(res, "caixa.html");
      if (m === "GET" && /^\/(estilo\.css|lider\.js|painel\.js|caixa\.js|comum\.js)$/.test(r)) return arquivo(res, r.slice(1));

      if (!r.startsWith("/api/") && !r.startsWith("/dev/api/")) { res.writeHead(404, cabecalhos); return res.end("Não encontrado"); }

      // ---- Proteção contra requisições de outros sites (CSRF) ----
      if (m !== "GET") {
        if (req.headers["x-piloto"] !== "1") throw new ErroAcesso(403, "Requisição recusada.", "csrf");
        const origem = req.headers.origin;
        if (origem && origem !== BASE && origem !== `http://127.0.0.1:${PORTA}`) throw new ErroAcesso(403, "Origem recusada.", "csrf");
      }
      const sid = cookie(req).sid;
      const meta = { agente: req.headers["user-agent"] || "" };
      const corpo = m === "GET" ? {} : await lerCorpo(req);
      const S = p.servico;

      // ---- Convite (líder) ----
      if (m === "POST" && r === "/api/convite/abrir") return json(res, 200, S.abrirConvite(corpo.token));
      if (m === "POST" && r === "/api/convite/codigo") return json(res, 200, S.enviarCodigoConvite(corpo.token)); // destinatário NUNCA vem do corpo
      if (m === "POST" && r === "/api/convite/verificar") {
        const s = S.verificarCodigoConvite(corpo.token, corpo.codigo, meta);
        return json(res, 200, { papel: s.papel }, setSessao(s.sessaoId));
      }
      // ---- Entrada do pastor / suporte ----
      if (m === "POST" && r === "/api/entrar") return json(res, 200, S.entrarPorEmail(corpo.email));
      if (m === "POST" && r === "/api/entrar/verificar") {
        const s = S.verificarCodigoEmail(corpo.email, corpo.codigo, meta);
        return json(res, 200, { papel: s.papel }, setSessao(s.sessaoId));
      }
      if (m === "POST" && r === "/api/sair") { S.encerrarSessao(sid); return json(res, 200, { ok: true }, limpar); }
      if (m === "GET" && r === "/api/eu") { const s = S.sessao(sid); return json(res, 200, { email: s.email, papel: s.papel }); }

      // ---- Operações protegidas (todas exigem sessão no servidor) ----
      if (m === "GET" && r === "/api/formulario") return json(res, 200, S.lerFormulario(sid));
      if (m === "PUT" && r === "/api/rascunho") return json(res, 200, S.salvarRascunho(sid, corpo));
      if (m === "GET" && r === "/api/revisao") return json(res, 200, S.revisao(sid));
      if (m === "POST" && r === "/api/enviar") return json(res, 200, S.enviar(sid, corpo, meta));
      let k;
      if (m === "GET" && (k = r.match(/^\/api\/versao\/([A-Za-z0-9-]+)$/))) return json(res, 200, S.lerVersao(sid, k[1]));
      if (m === "GET" && (k = r.match(/^\/api\/comprovante\/([A-Za-z0-9-]+)$/))) return json(res, 200, S.comprovante(sid, k[1]));
      if (m === "GET" && r === "/api/pastor") return json(res, 200, S.listarParaPastor(sid));
      if (m === "POST" && r === "/api/pastor/aceitar") return json(res, 200, S.aceitarComoPastor(sid, corpo, meta));
      if (m === "GET" && r === "/api/suporte") return json(res, 200, S.statusSuporte(sid));
      if (m === "GET" && r === "/api/chave-publica") return json(res, 200, { algoritmo: "Ed25519", chavePublica: p.chaves.publica });
      if (m === "GET" && r === "/api/privacidade") return json(res, 200, p.cfg.privacidade);
      if (m === "GET" && r === "/api/prontidao") return json(res, 200, { bloqueios: bloqueiosDeProducao(p.cfg) });

      // ---- Somente no ambiente local: caixa de e-mail simulada e convites fictícios ----
      if (m === "GET" && r === "/dev/api/caixa") return json(res, 200, { contas: Object.values(CONTAS), mensagens: p.caixa.todas().slice().reverse() });
      if (m === "GET" && r === "/dev/api/convites") return json(res, 200, convites);

      throw new ErroAcesso(404, "Rota inexistente.", "rota");
    } catch (e) {
      if (e instanceof ErroAcesso) return json(res, e.status, { erro: e.message, codigo: e.codigo }, e.codigo === "sessao_expirada" ? limpar : {});
      console.error(e); return json(res, 500, { erro: "Erro interno." });
    }
  }).on("listening", () => {
    console.log(`\nPILOTO · Etapa 1 · somente dados fictícios · ${BASE}\n`);
    console.log(`Caixa de e-mail simulada: ${BASE}/dev/caixa`);
    console.log(`Painel (pastor/suporte):   ${BASE}/painel`);
    for (const c of convites) console.log(`Convite ${c.departamento} → ${c.para}\n  ${c.link}`);
    console.log("");
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) criarApp().listen(PORTA, "127.0.0.1");
