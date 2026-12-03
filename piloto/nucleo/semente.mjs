// Contas e departamentos FICTÍCIOS do piloto. Domínio .test é reservado e não entrega e-mail real.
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

export function criarCaixaLocal() {
  const msgs = [];
  return {
    enviarEmail: (m) => { msgs.push({ ...m, em: new Date().toISOString() }); },
    de: (para) => msgs.filter(m => m.para === para),
    ultimoCodigo: (para) => { const m = msgs.filter(x => x.para === para).at(-1); return m ? m.texto.match(/\b(\d{6})\b/)[1] : null; },
    todas: () => msgs,
  };
}

export function montarPiloto({ agora, arquivo, urlBase = "" } = {}) {
  const cfg = carregarConfig();
  const arm = criarArmazenamento({ arquivo });
  const caixa = criarCaixaLocal();
  const chaves = gerarParDeChaves();
  const servico = criarServico({
    arm, segredo: tokenAleatorio(48), chaves, enviarEmail: caixa.enviarEmail,
    agora: agora || (() => new Date()), termo: cfg.termo, flags: cfg.piloto.flags, urlBase,
  });
  servico.adicionarDepartamento({ id: "presidencia", nome: "Presidência" });
  servico.adicionarDepartamento({ id: "tesouraria", nome: "Tesouraria (fictícia)" });
  servico.autorizarConta({ email: CONTAS.liderPresidencia, papel: "LIDER", departamentoId: "presidencia" });
  servico.autorizarConta({ email: CONTAS.liderTesouraria, papel: "LIDER", departamentoId: "tesouraria" });
  servico.autorizarConta({ email: CONTAS.pastor, papel: "PASTOR", atribuicoes: ["presidencia"] });
  servico.autorizarConta({ email: CONTAS.pastorOutro, papel: "PASTOR", atribuicoes: ["tesouraria"] });
  servico.autorizarConta({ email: CONTAS.suporte, papel: "SUPORTE" });
  return { servico, caixa, chaves, arm, cfg };
}
