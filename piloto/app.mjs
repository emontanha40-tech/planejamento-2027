// Rotas do piloto, independentes de onde rodam (computador local ou AWS Lambda).
// tratar(req) recebe { metodo, caminho, cabecalhos (minúsculos), corpo (texto), ip, base } e devolve
// { status, cabecalhos, corpo, cookies }.
import { ErroAcesso } from "./nucleo/servico.mjs";
import { bloqueiosDeProducao } from "./nucleo/config.mjs";
import { CONTAS, convitesDeDemonstracao } from "./nucleo/semente.mjs";
import { sha256, iguaisSeguro } from "./nucleo/cripto.mjs";
import { web } from "./embutidos.mjs";

const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
const SEG = {
  "Content-Security-Policy": CSP, "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY", "Cache-Control": "no-store", "Permissions-Policy": "microphone=(), camera=(), geolocation=()",
  "Cross-Origin-Opener-Policy": "same-origin", "X-Robots-Tag": "noindex, nofollow",
};
const TIPOS = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8" };

/** Senha do ambiente de teste (Basic Auth). Devolve a resposta 401 quando falta ou está errada; null quando liberado. */
export function portaoDeSenha(cabecalhos, senhaHash) {
  if (!senhaHash) return null;
  const a = cabecalhos.authorization || "";
  const senha = a.startsWith("Basic ") ? Buffer.from(a.slice(6), "base64").toString("utf8").split(":").slice(1).join(":") : "";
  if (senha && iguaisSeguro(sha256(senha), senhaHash)) return null;
  return { status: 401, cabecalhos: { ...SEG, "WWW-Authenticate": 'Basic realm="Piloto Etapa 1", charset="UTF-8"', "Content-Type": "text/plain; charset=utf-8" }, corpo: "Ambiente de teste protegido por senha.", cookies: [] };
}

/**
 * senhaHash: sha256 da senha do ambiente de teste (opcional). Quando definida, todo o site pede usuário e senha
 * (Basic Auth) antes de qualquer coisa — é a porta de entrada do ambiente de teste, além da segurança do piloto.
 */
export function criarTratador({ senhaHash = null } = {}) {
  const porIp = new Map();
  const limiteIp = (ip) => {
    const t = Date.now(), l = (porIp.get(ip) || []).filter(x => x > t - 60_000);
    l.push(t); porIp.set(ip, l); return l.length <= 120;
  };

  return function tratar(req, p) {
    const https = req.base.startsWith("https://");
    const json = (status, obj, cookies = []) => ({ status, cabecalhos: { ...SEG, "Content-Type": "application/json; charset=utf-8" }, corpo: JSON.stringify(obj), cookies });
    const pagina = (nome) => web[nome]
      ? { status: 200, cabecalhos: { ...SEG, "Content-Type": TIPOS[nome.split(".").pop()] }, corpo: web[nome], cookies: [] }
      : { status: 404, cabecalhos: SEG, corpo: "Não encontrado", cookies: [] };
    const ck = (v, idade) => `sid=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${idade}${https ? "; Secure" : ""}`;
    const setSessao = (id) => [ck(id, 7200)];
    const limpar = [ck("", 0)];
    const url = new URL(req.caminho, req.base), r = url.pathname, m = req.metodo;

    try {
      const barrado = portaoDeSenha(req.cabecalhos, senhaHash);
      if (barrado) return barrado;
      if (!limiteIp(req.ip)) throw new ErroAcesso(429, "Muitas requisições.", "limite_ip");

      // ---- Páginas ----
      if (m === "GET" && (r === "/" || r === "/painel")) return pagina("painel.html");
      if (m === "GET" && (r === "/c" || /^\/c\/[A-Za-z0-9_-]+$/.test(r))) return pagina("lider.html");
      if (m === "GET" && r === "/dev/caixa") return pagina("caixa.html");
      if (m === "GET" && /^\/(estilo\.css|lider\.js|painel\.js|caixa\.js|comum\.js)$/.test(r)) return pagina(r.slice(1));
      if (!r.startsWith("/api/") && !r.startsWith("/dev/api/")) return pagina("inexistente");

      // ---- Proteção contra requisições de outros sites (CSRF) ----
      if (m !== "GET") {
        if (req.cabecalhos["x-piloto"] !== "1") throw new ErroAcesso(403, "Requisição recusada.", "csrf");
        const origem = req.cabecalhos.origin;
        if (origem && origem !== req.base && origem !== req.base.replace("localhost", "127.0.0.1")) throw new ErroAcesso(403, "Origem recusada.", "csrf");
      }
      const sid = Object.fromEntries((req.cabecalhos.cookie || "").split(";").map(c => c.trim().split("=")).filter(x => x[0])).sid;
      const meta = { agente: req.cabecalhos["user-agent"] || "" };
      let corpo = {};
      if (m !== "GET" && req.corpo) {
        if (req.corpo.length > 20_000) throw new ErroAcesso(413, "Envio grande demais.", "grande");
        try { corpo = JSON.parse(req.corpo); } catch { throw new ErroAcesso(400, "JSON inválido.", "invalido"); }
      }
      const S = p.servico;

      // ---- Convite (líder) ----
      if (m === "POST" && r === "/api/convite/abrir") return json(200, S.abrirConvite(corpo.token));
      if (m === "POST" && r === "/api/convite/codigo") return json(200, S.enviarCodigoConvite(corpo.token)); // destinatário NUNCA vem do corpo
      if (m === "POST" && r === "/api/convite/verificar") { const s = S.verificarCodigoConvite(corpo.token, corpo.codigo, meta); return json(200, { papel: s.papel }, setSessao(s.sessaoId)); }
      // ---- Pastor / suporte ----
      if (m === "POST" && r === "/api/entrar") return json(200, S.entrarPorEmail(corpo.email));
      if (m === "POST" && r === "/api/entrar/verificar") { const s = S.verificarCodigoEmail(corpo.email, corpo.codigo, meta); return json(200, { papel: s.papel }, setSessao(s.sessaoId)); }
      if (m === "POST" && r === "/api/sair") { S.encerrarSessao(sid); return json(200, { ok: true }, limpar); }
      if (m === "GET" && r === "/api/eu") { const s = S.sessao(sid); return json(200, { email: s.email, papel: s.papel }); }
      // ---- Operações protegidas (todas exigem sessão no servidor) ----
      if (m === "GET" && r === "/api/formulario") return json(200, S.lerFormulario(sid));
      if (m === "PUT" && r === "/api/rascunho") return json(200, S.salvarRascunho(sid, corpo));
      if (m === "GET" && r === "/api/revisao") return json(200, S.revisao(sid));
      if (m === "POST" && r === "/api/enviar") return json(200, S.enviar(sid, corpo, meta));
      let k;
      if (m === "GET" && (k = r.match(/^\/api\/versao\/([A-Za-z0-9-]+)$/))) return json(200, S.lerVersao(sid, k[1]));
      if (m === "GET" && (k = r.match(/^\/api\/comprovante\/([A-Za-z0-9-]+)$/))) return json(200, S.comprovante(sid, k[1]));
      if (m === "GET" && r === "/api/pastor") return json(200, S.listarParaPastor(sid));
      if (m === "POST" && r === "/api/pastor/aceitar") return json(200, S.aceitarComoPastor(sid, corpo, meta));
      if (m === "GET" && r === "/api/suporte") return json(200, S.statusSuporte(sid));
      if (m === "GET" && r === "/api/chave-publica") return json(200, { algoritmo: "Ed25519", chavePublica: p.chaves.publica });
      if (m === "GET" && r === "/api/privacidade") return json(200, p.cfg.privacidade);
      if (m === "GET" && r === "/api/prontidao") return json(200, { bloqueios: bloqueiosDeProducao(p.cfg) });
      // ---- Somente ambiente de teste: caixa de e-mail simulada e convites fictícios ----
      if (m === "GET" && r === "/dev/api/caixa") return json(200, { contas: Object.values(CONTAS), mensagens: p.caixa.todas().reverse() });
      if (m === "GET" && r === "/dev/api/convites") return json(200, convitesDeDemonstracao(p).map(c => ({ para: c.para, departamento: c.departamento, link: `${req.base}/c/${c.token}` })));

      throw new ErroAcesso(404, "Rota inexistente.", "rota");
    } catch (e) {
      if (e instanceof ErroAcesso) return json(e.status, { erro: e.message, codigo: e.codigo }, e.codigo === "sessao_expirada" ? limpar : []);
      if (e && e.repetir) throw e;
      console.error(e); return json(500, { erro: "Erro interno." });
    }
  };
}
