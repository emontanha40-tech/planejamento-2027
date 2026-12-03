// Contas e departamentos FICTÍCIOS do piloto. Domínio .test é reservado e não entrega e-mail real.
// Na primeira execução: cria segredo, chaves, contas e convites e guarda tudo no armazenamento.
import { criarArmazenamento } from "./armazenamento.mjs";
import { criarServico } from "./servico.mjs";
import { carregarConfig } from "./config.mjs";
import { gerarParDeChaves, tokenAleatorio } from "./cripto.mjs";

export const CONTAS = {
  liderPresidencia: "lider.presidencia@exemplo.test",
  liderTesouraria: "lider.tesouraria@exemplo.test",
  pastor: "pastor.ficticio@exemplo.test",
  pastorOutro: "pastor.outro@exemplo.test",
  suporte: "suporte@exemplo.test",
  intruso: "pessoa.encaminhada@exemplo.test",
};

/** Caixa de e-mail SIMULADA, guardada no próprio armazenamento (só para o piloto). */
export function criarCaixa(arm, agora) {
  const todas = () => arm.listar("caixa").sort((a, b) => a.seq - b.seq);
  return {
    enviarEmail: (m) => { const seq = todas().length + 1; arm.gravar("caixa", String(seq).padStart(6, "0") + "-" + tokenAleatorio(4), { ...m, seq, em: agora().toISOString() }); },
    de: (para) => todas().filter(m => m.para === para),
    ultimoCodigo: (para) => { const m = todas().filter(x => x.para === para).at(-1); return m ? m.texto.match(/\b(\d{6})\b/)[1] : null; },
    todas,
  };
}

export function montarPiloto({ agora = () => new Date(), arquivo, arm, urlBase = "" } = {}) {
  const cfg = carregarConfig();
  arm ||= criarArmazenamento({ arquivo });
  const caixa = criarCaixa(arm, agora);
  let base = arm.ler("config", "semente");
  const novo = !base;
  if (novo) base = { segredo: tokenAleatorio(48), chaves: gerarParDeChaves(), criadaEm: agora().toISOString() };
  const servico = criarServico({
    arm, segredo: base.segredo, chaves: base.chaves, enviarEmail: caixa.enviarEmail,
    agora, termo: cfg.termo, flags: cfg.piloto.flags, urlBase,
  });
  if (novo) {
    arm.gravar("config", "semente", base);
    servico.adicionarDepartamento({ id: "presidencia", nome: "Presidência" });
    servico.adicionarDepartamento({ id: "tesouraria", nome: "Tesouraria (fictícia)" });
    servico.autorizarConta({ email: CONTAS.liderPresidencia, papel: "LIDER", departamentoId: "presidencia" });
    servico.autorizarConta({ email: CONTAS.liderTesouraria, papel: "LIDER", departamentoId: "tesouraria" });
    servico.autorizarConta({ email: CONTAS.pastor, papel: "PASTOR", atribuicoes: ["presidencia"] });
    servico.autorizarConta({ email: CONTAS.pastorOutro, papel: "PASTOR", atribuicoes: ["tesouraria"] });
    servico.autorizarConta({ email: CONTAS.suporte, papel: "SUPORTE" });
  }
  return { servico, caixa, chaves: base.chaves, arm, cfg };
}

/** Convites de demonstração (só ambiente de teste): o token fica guardado para a caixa simulada mostrar o link. */
export function convitesDeDemonstracao(p) {
  let lista = p.arm.listar("devconvites").sort((a, b) => a.ordem - b.ordem);
  if (!lista.length) {
    lista = [
      { ordem: 1, para: CONTAS.liderPresidencia, departamento: "Presidência", departamentoId: "presidencia" },
      { ordem: 2, para: CONTAS.liderTesouraria, departamento: "Tesouraria (fictícia)", departamentoId: "tesouraria" },
    ].map(c => ({ ...c, token: p.servico.criarConvite({ departamentoId: c.departamentoId, email: c.para }).token }));
    lista.forEach(c => p.arm.gravar("devconvites", String(c.ordem), c));
  }
  return lista;
}
