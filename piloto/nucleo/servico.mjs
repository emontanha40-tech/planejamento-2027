// Regras do piloto — Etapa 1 (consulta aos departamentos).
// Tudo o que decide acesso acontece AQUI, no servidor. A tela nunca decide quem pode ver o quê.
import {
  tokenAleatorio, codigoNumerico, hmac, iguaisSeguro, canonico, hashConteudo, sha256,
  assinar, impressaoDaChave,
} from "./cripto.mjs";
import { criarAuditoria } from "./auditoria.mjs";

export class ErroAcesso extends Error {
  constructor(status, mensagem, codigo) { super(mensagem); this.status = status; this.codigo = codigo; }
}
const negar = (status, msg, codigo) => { throw new ErroAcesso(status, msg, codigo); };

export const LIMITES = {
  conviteValidadeDias: 14,
  codigoValidadeMin: 10,
  codigoTentativas: 5,          // tentativas por código; depois disso o código é inutilizado
  envioIntervaloSeg: 60,        // espera mínima entre dois envios de código
  enviosPorHora: 3,             // máximo de códigos por convite (ou e-mail) por hora
  falhasPorHora: 10,            // falhas somadas por hora antes de bloquear o convite por 1 h
  sessaoMaxMin: 120,
  sessaoInativaMin: 30,
  textoMax: 5000,
  prioridadeMax: 200,
};

const PAPEIS = new Set(["LIDER", "PASTOR", "SUPORTE"]);
const min = (n) => n * 60_000;

export function mascararEmail(e) {
  const [u, d] = String(e).split("@");
  return `${u.slice(0, 2)}${"•".repeat(Math.max(3, u.length - 2))}@${d}`;
}
const normEmail = (e) => String(e || "").trim().toLowerCase();

export function criarServico({ arm, segredo, chaves, enviarEmail, agora = () => new Date(), termo, flags, urlBase = "" }) {
  if (!segredo || segredo.length < 32) throw new Error("Segredo do servidor ausente ou curto.");
  const aud = criarAuditoria(arm, agora);
  const h = (t) => hmac(segredo, t);
  const ts = () => agora().getTime();

  // ---------- Cadastro prévio (feito por quem administra o piloto; aqui só com dados fictícios) ----------
  function adicionarDepartamento({ id, nome }) {
    arm.gravar("departamentos", id, { id, nome });
  }
  function autorizarConta({ email, papel, departamentoId = null, atribuicoes = [] }) {
    email = normEmail(email);
    if (!PAPEIS.has(papel)) throw new Error("Papel inválido.");
    if (papel === "LIDER" && !arm.ler("departamentos", departamentoId)) throw new Error("Departamento inexistente.");
    arm.gravar("contas", email, { email, papel, departamentoId: papel === "LIDER" ? departamentoId : null, atribuicoes: papel === "PASTOR" ? atribuicoes : [], ativa: true });
    aud.registrar("conta_autorizada", { ator: "administração do piloto", departamentoId, conta: email, papelConta: papel });
  }

  // ---------- 1. Convite vinculado ao departamento + e-mail individual ----------
  function criarConvite({ departamentoId, email, criadoPor = "administração do piloto" }) {
    email = normEmail(email);
    const conta = arm.ler("contas", email);
    if (!conta || !conta.ativa || conta.papel !== "LIDER" || conta.departamentoId !== departamentoId)
      throw new Error("Convite recusado: o e-mail precisa estar previamente autorizado como líder deste departamento.");
    const token = tokenAleatorio(32), id = tokenAleatorio(9);
    arm.gravar("convites", h("convite:" + token), {
      id, departamentoId, email, criadoEm: agora().toISOString(),
      expiraEm: new Date(ts() + LIMITES.conviteValidadeDias * 86_400_000).toISOString(), revogado: false,
    });
    aud.registrar("convite_criado", { ator: criadoPor, departamentoId, conviteId: id, destinatario: email });
    return { token, link: `${urlBase}/c/${token}`, conviteId: id };
  }

  const buscarConvite = (token) => {
    if (typeof token !== "string" || token.length < 20) return null;
    return arm.ler("convites", h("convite:" + token));
  };
  function conviteValido(token) {
    const c = buscarConvite(token);
    if (!c) negar(404, "Convite inválido.", "convite_invalido");
    if (c.revogado) negar(410, "Este convite foi revogado.", "convite_revogado");
    if (Date.parse(c.expiraEm) < ts()) negar(410, "Este convite expirou. Peça um novo ao pastor.", "convite_expirado");
    const conta = arm.ler("contas", c.email);
    if (!conta || !conta.ativa || conta.departamentoId !== c.departamentoId) negar(403, "Convite sem autorização vigente.", "conta_inativa");
    return c;
  }

  /** Dados mínimos para a tela de entrada. Não revela o e-mail completo. */
  function abrirConvite(token) {
    const c = conviteValido(token);
    return { departamento: arm.ler("departamentos", c.departamentoId).nome, destinatario: mascararEmail(c.email) };
  }

  // ---- Limites de envio e de tentativas ----
  function checarEnvio(alvo) {
    const l = arm.ler("limites", alvo) || { envios: [], falhas: [], bloqueadoAte: 0 };
    const t = ts(), hora = t - min(60);
    l.envios = l.envios.filter(x => x > hora); l.falhas = l.falhas.filter(x => x > hora);
    if (l.bloqueadoAte > t) negar(429, "Muitas tentativas. Tente de novo mais tarde.", "bloqueado");
    if (l.envios.length && t - l.envios.at(-1) < LIMITES.envioIntervaloSeg * 1000) negar(429, "Aguarde um minuto para pedir outro código.", "aguarde");
    if (l.envios.length >= LIMITES.enviosPorHora) negar(429, "Limite de códigos atingido. Tente de novo em 1 hora.", "limite_envios");
    l.envios.push(t); arm.gravar("limites", alvo, l);
  }
  function registrarFalha(alvo) {
    const l = arm.ler("limites", alvo) || { envios: [], falhas: [], bloqueadoAte: 0 };
    l.falhas = l.falhas.filter(x => x > ts() - min(60)); l.falhas.push(ts());
    if (l.falhas.length >= LIMITES.falhasPorHora) l.bloqueadoAte = ts() + min(60);
    arm.gravar("limites", alvo, l);
    return l.bloqueadoAte > ts();
  }
  function emitirCodigo(alvo, email, contexto) {
    const codigo = codigoNumerico();
    arm.gravar("codigos", alvo, { codigoHash: h(alvo + ":" + codigo), expiraEm: ts() + min(LIMITES.codigoValidadeMin), tentativas: 0, usado: false });
    enviarEmail({
      para: email,
      assunto: "Seu código de acesso · Planejamento 2027 (PILOTO)",
      texto: `Seu código é ${codigo}.\nEle vale por ${LIMITES.codigoValidadeMin} minutos e só pode ser usado uma vez.\n${contexto}\nSe você não pediu este código, ignore esta mensagem. Ninguém da equipe pedirá este código a você.`,
    });
  }
  function conferirCodigo(alvo, codigo) {
    const c = arm.ler("codigos", alvo);
    const falhar = (msg) => {
      if (c) { c.tentativas++; if (c.tentativas >= LIMITES.codigoTentativas) c.usado = true; arm.gravar("codigos", alvo, c); }
      const bloqueado = registrarFalha(alvo);
      negar(401, bloqueado ? "Muitas tentativas. Acesso bloqueado por 1 hora." : msg, bloqueado ? "bloqueado" : "codigo_incorreto");
    };
    const l = arm.ler("limites", alvo);
    if (l && l.bloqueadoAte > ts()) negar(429, "Muitas tentativas. Tente de novo mais tarde.", "bloqueado");
    if (!c || c.usado) falhar("Código inválido ou já utilizado. Peça um novo.");
    if (c.expiraEm < ts()) falhar("Código expirado. Peça um novo.");
    if (!/^\d{6}$/.test(String(codigo)) || !iguaisSeguro(c.codigoHash, h(alvo + ":" + codigo))) falhar("Código incorreto.");
    c.usado = true; arm.gravar("codigos", alvo, c);   // uso único
  }

  /** Envia o código SOMENTE para o e-mail gravado no convite. Não aceita destinatário vindo da tela. */
  function enviarCodigoConvite(token) {
    const c = conviteValido(token), alvo = "convite:" + c.id;
    try { checarEnvio(alvo); } catch (e) { aud.registrar("codigo_recusado", { departamentoId: c.departamentoId, conviteId: c.id, motivo: e.codigo }); throw e; }
    emitirCodigo(alvo, c.email, `Departamento: ${arm.ler("departamentos", c.departamentoId).nome}.`);
    aud.registrar("codigo_enviado", { departamentoId: c.departamentoId, conviteId: c.id, destinatario: c.email });
    return { enviadoPara: mascararEmail(c.email) };
  }

  function verificarCodigoConvite(token, codigo, meta = {}) {
    const c = conviteValido(token), alvo = "convite:" + c.id;
    try { conferirCodigo(alvo, codigo); }
    catch (e) { aud.registrar("codigo_falhou", { departamentoId: c.departamentoId, conviteId: c.id, motivo: e.codigo }); throw e; }
    return criarSessao(arm.ler("contas", c.email), { origem: "convite", conviteId: c.id, ...meta });
  }

  // Pastor e suporte entram pelo próprio e-mail autorizado (líder entra só por convite).
  function entrarPorEmail(email) {
    email = normEmail(email);
    const conta = arm.ler("contas", email), alvo = "email:" + h(email);
    if (conta && conta.ativa && conta.papel !== "LIDER") {
      try { checarEnvio(alvo); emitirCodigo(alvo, email, "Acesso ao painel do piloto."); aud.registrar("codigo_enviado", { papel: conta.papel, destinatario: email }); }
      catch (e) { if (e.status === 429) aud.registrar("codigo_recusado", { papel: conta.papel, motivo: e.codigo }); else throw e; }
    }
    return { mensagem: "Se este e-mail estiver autorizado, você receberá um código." }; // resposta igual sempre
  }
  function verificarCodigoEmail(email, codigo, meta = {}) {
    email = normEmail(email);
    const conta = arm.ler("contas", email), alvo = "email:" + h(email);
    if (!conta || !conta.ativa || conta.papel === "LIDER") negar(401, "Código incorreto.", "codigo_incorreto");
    try { conferirCodigo(alvo, codigo); }
    catch (e) { aud.registrar("codigo_falhou", { papel: conta.papel, motivo: e.codigo }); throw e; }
    return criarSessao(conta, { origem: "email", ...meta });
  }

  // ---------- Sessões no servidor ----------
  function criarSessao(conta, meta) {
    const id = tokenAleatorio(32);
    arm.gravar("sessoes", h("sessao:" + id), {
      email: conta.email, papel: conta.papel, departamentoId: conta.departamentoId,
      criadaEm: ts(), vistaEm: ts(), origem: meta.origem, conviteId: meta.conviteId || null,
      agenteHash: meta.agente ? sha256(meta.agente).slice(0, 16) : null,
    });
    aud.registrar("sessao_criada", { ator: conta.email, papel: conta.papel, departamentoId: conta.departamentoId, origem: meta.origem });
    return { sessaoId: id, papel: conta.papel };
  }
  function sessao(id) {
    if (typeof id !== "string" || id.length < 20) negar(401, "Entre com o código enviado ao seu e-mail.", "sem_sessao");
    const k = h("sessao:" + id), s = arm.ler("sessoes", k);
    if (!s) negar(401, "Sessão inválida. Entre de novo.", "sem_sessao");
    if (ts() - s.criadaEm > min(LIMITES.sessaoMaxMin) || ts() - s.vistaEm > min(LIMITES.sessaoInativaMin)) {
      arm.apagar("sessoes", k); negar(401, "Sua sessão expirou. Entre de novo.", "sessao_expirada");
    }
    const conta = arm.ler("contas", s.email);   // autorização revalidada a cada pedido
    if (!conta || !conta.ativa || conta.papel !== s.papel || conta.departamentoId !== s.departamentoId) {
      arm.apagar("sessoes", k); negar(401, "Autorização encerrada.", "conta_inativa");
    }
    s.vistaEm = ts(); arm.gravar("sessoes", k, s);
    return { ...s, atribuicoes: conta.atribuicoes };
  }
  const encerrarSessao = (id) => { if (typeof id === "string") arm.apagar("sessoes", h("sessao:" + id)); };

  // ---------- Autorização ----------
  function exigirLider(s) { if (s.papel !== "LIDER") negar(403, "Acesso restrito ao líder do departamento.", "papel"); }
  function podeVerVersao(s, v) {
    if (s.papel === "LIDER") return v.departamentoId === s.departamentoId && v.autor === s.email;
    if (s.papel === "PASTOR") return s.atribuicoes.includes(v.departamentoId);
    return false; // SUPORTE e qualquer outro papel: nunca veem conteúdo
  }
  function negarAcesso(s, alvo) {
    aud.registrar("acesso_negado", { ator: s.email, papel: s.papel, departamentoId: alvo.departamentoId ?? null, recurso: alvo.recurso });
    negar(403, "Você não tem acesso a este conteúdo.", "sem_permissao");
  }

  // ---------- Conteúdo (rascunho) ----------
  const PERMITIDOS = new Set(["texto", "prioridades"]);
  function validarConteudo(entrada) {
    if (!entrada || typeof entrada !== "object") negar(400, "Conteúdo inválido.", "invalido");
    for (const k of Object.keys(entrada)) if (!PERMITIDOS.has(k))
      negar(400, k === "anexos" || k === "audios" ? "Áudio e anexos estão desativados no piloto." : `Campo não permitido: ${k}`, "campo_nao_permitido");
    const texto = String(entrada.texto ?? "").replace(/\r\n/g, "\n").trim();
    const prioridades = Array.isArray(entrada.prioridades) ? entrada.prioridades.map(p => String(p).trim()).filter(Boolean) : [];
    if (texto.length > LIMITES.textoMax) negar(400, "Texto longo demais.", "invalido");
    if (prioridades.length > 3) negar(400, "No máximo 3 prioridades.", "invalido");
    if (prioridades.some(p => p.length > LIMITES.prioridadeMax)) negar(400, "Prioridade longa demais.", "invalido");
    return { texto, prioridades };
  }
  const chaveRascunho = (s) => `${s.departamentoId}|${s.email}`;
  const versoesDe = (dep, autor) => arm.listar("versoes", v => v.departamentoId === dep && v.autor === autor).sort((a, b) => a.numero - b.numero);
  const aceitesDe = (protocolo) => arm.listar("aceites", a => a.protocolo === protocolo).sort((a, b) => a.em.localeCompare(b.em));
  const termoPublico = () => ({ versao: termo.versao, hash: termo.hash, texto: termo.texto });

  function lerFormulario(sid) {
    const s = sessao(sid); exigirLider(s);
    const dep = arm.ler("departamentos", s.departamentoId);
    const vs = versoesDe(s.departamentoId, s.email);
    return {
      conta: s.email, departamento: dep, flags,
      rascunho: arm.ler("rascunhos", chaveRascunho(s)) || { texto: "", prioridades: [] },
      versoes: vs.map(v => resumoVersao(v)),
      termo: termoPublico(),
    };
  }
  function salvarRascunho(sid, entrada) {
    const s = sessao(sid); exigirLider(s);
    const c = validarConteudo(entrada);
    arm.gravar("rascunhos", chaveRascunho(s), { ...c, salvoEm: agora().toISOString() });
    aud.registrar("rascunho_salvo", { ator: s.email, papel: s.papel, departamentoId: s.departamentoId });
    return { ok: true };
  }
  const montarConteudo = (s, r) => ({
    departamentoId: s.departamentoId, departamento: arm.ler("departamentos", s.departamentoId).nome,
    texto: r.texto, prioridades: r.prioridades,
  });

  // ---------- 2. Revisão, envio e aceite ----------
  function revisao(sid) {
    const s = sessao(sid); exigirLider(s);
    const r = arm.ler("rascunhos", chaveRascunho(s));
    if (!r || (!r.texto && !r.prioridades.length)) negar(400, "Escreva sua resposta antes de revisar.", "vazio");
    const conteudo = montarConteudo(s, r), vs = versoesDe(s.departamentoId, s.email);
    return { conteudo, conteudoHash: hashConteudo(conteudo), termo: termoPublico(), proximaVersao: vs.length + 1, retificacao: vs.length > 0 };
  }

  function enviar(sid, { conteudoHash, termoVersao, aceite }, meta = {}) {
    const s = sessao(sid); exigirLider(s);
    if (aceite !== true) negar(400, "Para enviar, é preciso aceitar o termo.", "sem_aceite");
    if (termoVersao !== termo.versao) negar(409, "O termo foi atualizado. Revise de novo.", "termo_mudou");
    const rev = revisao(sid);
    // O aceite vale só para o que foi mostrado: se o rascunho mudou depois da revisão, recusa.
    if (!iguaisSeguro(String(conteudoHash), rev.conteudoHash)) negar(409, "A resposta mudou depois da revisão. Revise de novo antes de enviar.", "conteudo_mudou");
    const vs = versoesDe(s.departamentoId, s.email), ant = vs.at(-1);
    if (ant && ant.conteudoHash === rev.conteudoHash) negar(409, "Esta versão é idêntica à anterior. Nada para retificar.", "sem_mudanca");

    const em = agora().toISOString(), numero = vs.length + 1;
    const protocolo = `ET1-${s.departamentoId.toUpperCase()}-V${numero}-${tokenAleatorio(5).replace(/[-_]/g, "X").toUpperCase()}`;
    const versao = {
      protocolo, numero, retificaProtocolo: ant ? ant.protocolo : null,
      departamentoId: s.departamentoId, autor: s.email, criadaEm: em,
      conteudo: rev.conteudo, conteudoHash: rev.conteudoHash,
      termoVersao: termo.versao, termoHash: termo.hash, ambiente: "PILOTO",
    };
    arm.inserirImutavel("versoes", protocolo, versao);
    aud.registrar("versao_criada", { ator: s.email, papel: s.papel, departamentoId: s.departamentoId, protocolo, numero, conteudoHash: rev.conteudoHash, retificaProtocolo: versao.retificaProtocolo });
    registrarAceite(s, versao, meta);
    return { protocolo, numero };
  }

  function registrarAceite(s, versao, meta) {
    const ac = {
      id: tokenAleatorio(9), protocolo: versao.protocolo, papel: s.papel, conta: s.email,
      em: agora().toISOString(), termoVersao: versao.termoVersao, termoHash: versao.termoHash,
      conteudoHash: versao.conteudoHash, origemSessao: s.origem, agenteHash: meta.agente ? sha256(meta.agente).slice(0, 16) : null,
    };
    arm.inserirImutavel("aceites", `${versao.protocolo}|${s.papel}`, ac); // um aceite por papel por versão
    aud.registrar(s.papel === "LIDER" ? "aceite_lider" : "aceite_pastor", { ator: s.email, papel: s.papel, departamentoId: versao.departamentoId, protocolo: versao.protocolo, conteudoHash: versao.conteudoHash, termoVersao: versao.termoVersao });
    return ac;
  }

  function lerVersao(sid, protocolo) {
    const s = sessao(sid), v = arm.ler("versoes", String(protocolo));
    if (!v) { if (s.papel === "SUPORTE") negarAcesso(s, { recurso: "versao" }); negar(404, "Versão não encontrada.", "nao_encontrada"); }
    if (!podeVerVersao(s, v)) negarAcesso(s, { departamentoId: v.departamentoId, recurso: "versao" });
    aud.registrar("versao_lida", { ator: s.email, papel: s.papel, departamentoId: v.departamentoId, protocolo });
    const vs = versoesDe(v.departamentoId, v.autor);
    return { ...v, aceites: aceitesDe(protocolo), vigente: vs.at(-1).protocolo === protocolo };
  }

  const resumoVersao = (v) => {
    const ac = aceitesDe(v.protocolo);
    return { protocolo: v.protocolo, numero: v.numero, criadaEm: v.criadaEm, retificaProtocolo: v.retificaProtocolo,
      aceiteLider: ac.find(a => a.papel === "LIDER")?.em || null, aceitePastor: ac.find(a => a.papel === "PASTOR")?.em || null };
  };

  /** Painel do pastor no piloto: só departamentos atribuídos a ele. */
  function listarParaPastor(sid) {
    const s = sessao(sid);
    if (s.papel !== "PASTOR") negarAcesso(s, { recurso: "lista_pastor" });
    return s.atribuicoes.map(dep => {
      const vs = arm.listar("versoes", v => v.departamentoId === dep).sort((a, b) => a.numero - b.numero);
      return { departamento: arm.ler("departamentos", dep), versoes: vs.map(resumoVersao) };
    });
  }

  function aceitarComoPastor(sid, { protocolo, conteudoHash, termoVersao }, meta = {}) {
    const s = sessao(sid);
    if (s.papel !== "PASTOR") negarAcesso(s, { recurso: "aceite_pastor" });
    const v = arm.ler("versoes", String(protocolo));
    if (!v) negar(404, "Versão não encontrada.", "nao_encontrada");
    if (!podeVerVersao(s, v)) negarAcesso(s, { departamentoId: v.departamentoId, recurso: "aceite_pastor" });
    if (conteudoHash !== v.conteudoHash || termoVersao !== v.termoVersao) negar(409, "O conteúdo ou o termo não confere com a versão. Abra de novo.", "conteudo_mudou");
    const vigente = versoesDe(v.departamentoId, v.autor).at(-1);
    if (vigente.protocolo !== v.protocolo) negar(409, "Existe uma versão mais nova. O aceite deve ser feito na versão vigente.", "versao_antiga");
    if (arm.ler("aceites", `${v.protocolo}|PASTOR`)) negar(409, "Esta versão já foi aceita pelo pastor.", "ja_aceita");
    return registrarAceite(s, v, meta);
  }

  // ---------- Comprovante assinado ----------
  function comprovante(sid, protocolo) {
    const s = sessao(sid), v = arm.ler("versoes", String(protocolo));
    if (!v || !podeVerVersao(s, v)) negarAcesso(s, { departamentoId: v?.departamentoId ?? null, recurso: "comprovante" });
    const ac = aceitesDe(v.protocolo);
    const documento = {
      tipo: "comprovante-de-aceite · Etapa 1 · consulta aos departamentos",
      ambiente: "PILOTO — dados fictícios, sem validade institucional",
      natureza: "Aceite eletrônico com conta de e-mail verificada por código de uso único. NÃO é assinatura digital certificada (ICP-Brasil).",
      protocolo: v.protocolo, versao: v.numero, retificaProtocolo: v.retificaProtocolo,
      departamento: { id: v.departamentoId, nome: v.conteudo.departamento },
      contaVerificada: v.autor, registradaEm: v.criadaEm,
      termo: { versao: v.termoVersao, hash: v.termoHash },
      conteudo: v.conteudo, conteudoHash: v.conteudoHash,
      aceites: ac.map(a => ({ papel: a.papel, conta: a.conta, em: a.em, termoVersao: a.termoVersao, conteudoHash: a.conteudoHash })),
      pendente: ac.some(a => a.papel === "PASTOR") ? null : "aceite do pastor",
      emitidoEm: agora().toISOString(), emitidoPara: s.email,
      chave: { algoritmo: "Ed25519", impressao: impressaoDaChave(chaves.publica) },
    };
    const txt = canonico(documento), assinatura = assinar(chaves.privada, txt);
    const id = tokenAleatorio(9);
    arm.inserirImutavel("comprovantes", id, { id, protocolo: v.protocolo, emitidoPara: s.email, emitidoEm: documento.emitidoEm, documentoHash: sha256(txt) });
    aud.registrar("comprovante_emitido", { ator: s.email, papel: s.papel, departamentoId: v.departamentoId, protocolo: v.protocolo, documentoHash: sha256(txt) });
    return { documento, assinatura, chavePublica: chaves.publica };
  }

  // ---------- Suporte: só operação, nunca conteúdo ----------
  function statusSuporte(sid) {
    const s = sessao(sid);
    if (s.papel !== "SUPORTE") negarAcesso(s, { recurso: "status_suporte" });
    const deps = arm.listar("departamentos");
    return deps.map(d => ({
      departamento: d.nome,
      convites: arm.listar("convites", c => c.departamentoId === d.id).length,
      versoesRegistradas: arm.listar("versoes", v => v.departamentoId === d.id).length,
    }));
  }

  return {
    adicionarDepartamento, autorizarConta, criarConvite, abrirConvite, enviarCodigoConvite, verificarCodigoConvite,
    entrarPorEmail, verificarCodigoEmail, sessao, encerrarSessao, lerFormulario, salvarRascunho, revisao, enviar,
    lerVersao, listarParaPastor, aceitarComoPastor, comprovante, statusSuporte, auditoria: aud,
    revogarConvite(token) { const k = h("convite:" + token), c = arm.ler("convites", k); if (c) { c.revogado = true; arm.gravar("convites", k, c); aud.registrar("convite_revogado", { departamentoId: c.departamentoId, conviteId: c.id }); } },
  };
}
