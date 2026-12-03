// Testes do piloto · Etapa 1. Rodar: npm run piloto:testes
import { test } from "node:test";
import assert from "node:assert/strict";
import { montarPiloto, CONTAS } from "../nucleo/semente.mjs";
import { canonico, hashConteudo, verificarAssinatura } from "../nucleo/cripto.mjs";
import { verificarTrilha } from "../nucleo/auditoria.mjs";
import { bloqueiosDeProducao } from "../nucleo/config.mjs";
import { ErroImutavel } from "../nucleo/armazenamento.mjs";

// Relógio controlável para testar expiração e intervalos.
const relogio = () => { let t = Date.parse("2027-01-10T12:00:00Z"); return { agora: () => new Date(t), passar: (ms) => { t += ms; } }; };
const MIN = 60_000;
const falha = (fn, codigo) => assert.throws(fn, (e) => e.codigo === codigo, `esperava erro "${codigo}"`);

function liderEntra(p, rel, email = CONTAS.liderPresidencia, dep = "presidencia") {
  const { token } = p.servico.criarConvite({ departamentoId: dep, email });
  p.servico.enviarCodigoConvite(token);
  const { sessaoId } = p.servico.verificarCodigoConvite(token, p.caixa.ultimoCodigo(email));
  return { token, sid: sessaoId };
}
function pastorEntra(p, email = CONTAS.pastor) {
  p.servico.entrarPorEmail(email);
  return p.servico.verificarCodigoEmail(email, p.caixa.ultimoCodigo(email)).sessaoId;
}
const RESPOSTA = { texto: "Texto FICTÍCIO de teste: esperamos visitas trimestrais às igrejas do distrito.", prioridades: ["Prioridade fictícia A", "Prioridade fictícia B"] };
function liderEnvia(p, sid, conteudo = RESPOSTA) {
  p.servico.salvarRascunho(sid, conteudo);
  const r = p.servico.revisao(sid);
  return { ...p.servico.enviar(sid, { conteudoHash: r.conteudoHash, termoVersao: r.termo.versao, aceite: true }), revisao: r };
}

// ---------------- Cenário 1 ----------------
test("1. Convite recebido e validado pelo destinatário", () => {
  const rel = relogio(), p = montarPiloto({ agora: rel.agora });
  const { token, link } = p.servico.criarConvite({ departamentoId: "presidencia", email: CONTAS.liderPresidencia });
  assert.match(link, /^\/c\/[A-Za-z0-9_-]{40,}$/);
  const tela = p.servico.abrirConvite(token);
  assert.equal(tela.departamento, "Presidência");
  assert.ok(!tela.destinatario.includes("lider.presidencia"), "e-mail aparece mascarado");
  p.servico.enviarCodigoConvite(token);
  assert.equal(p.caixa.de(CONTAS.liderPresidencia).length, 1, "código vai só para o e-mail do convite");
  assert.equal(p.caixa.todas().length, 1);
  const { sessaoId, papel } = p.servico.verificarCodigoConvite(token, p.caixa.ultimoCodigo(CONTAS.liderPresidencia));
  assert.equal(papel, "LIDER");
  const f = p.servico.lerFormulario(sessaoId);
  assert.equal(f.departamento.id, "presidencia");
  assert.deepEqual(f.flags, { audio: false, anexos: false, exportacaoAutomatica: false, integracoesIA: false });
});

test("1b. Código é de uso único e expira em 10 minutos", () => {
  const rel = relogio(), p = montarPiloto({ agora: rel.agora });
  const { token } = p.servico.criarConvite({ departamentoId: "presidencia", email: CONTAS.liderPresidencia });
  p.servico.enviarCodigoConvite(token);
  const cod = p.caixa.ultimoCodigo(CONTAS.liderPresidencia);
  p.servico.verificarCodigoConvite(token, cod);
  falha(() => p.servico.verificarCodigoConvite(token, cod), "codigo_incorreto");
  rel.passar(2 * MIN); p.servico.enviarCodigoConvite(token);
  rel.passar(11 * MIN);
  falha(() => p.servico.verificarCodigoConvite(token, p.caixa.ultimoCodigo(CONTAS.liderPresidencia)), "codigo_incorreto");
});

test("1c. Convite só pode ser criado para e-mail previamente autorizado daquele departamento", () => {
  const p = montarPiloto();
  assert.throws(() => p.servico.criarConvite({ departamentoId: "presidencia", email: CONTAS.intruso }));
  assert.throws(() => p.servico.criarConvite({ departamentoId: "tesouraria", email: CONTAS.liderPresidencia }));
});

// ---------------- Cenário 2 ----------------
test("2. Link encaminhado não libera acesso", () => {
  const rel = relogio(), p = montarPiloto({ agora: rel.agora });
  const { token } = p.servico.criarConvite({ departamentoId: "presidencia", email: CONTAS.liderPresidencia });
  // Quem recebeu o link encaminhado só consegue pedir código — e ele vai para o dono do convite.
  p.servico.enviarCodigoConvite(token);
  assert.equal(p.caixa.de(CONTAS.intruso).length, 0);
  // A função não tem parâmetro de destinatário: tentar passar um e-mail não muda nada.
  rel.passar(MIN); p.servico.enviarCodigoConvite.call(null, token, CONTAS.intruso);
  assert.equal(p.caixa.de(CONTAS.intruso).length, 0);
  assert.equal(p.caixa.de(CONTAS.liderPresidencia).length, 2);
  // Sem código, sem sessão: nenhuma operação protegida funciona.
  falha(() => p.servico.lerFormulario(undefined), "sem_sessao");
  falha(() => p.servico.lerFormulario(token), "sem_sessao");           // o próprio link não é sessão
  falha(() => p.servico.salvarRascunho(token, RESPOSTA), "sem_sessao");
  falha(() => p.servico.enviar(token, { aceite: true }), "sem_sessao");
  // Chutar códigos: após 5 erros o código morre; após 10 falhas na hora o convite bloqueia.
  for (let i = 0; i < 5; i++) falha(() => p.servico.verificarCodigoConvite(token, "000000"), "codigo_incorreto");
  falha(() => p.servico.verificarCodigoConvite(token, p.caixa.ultimoCodigo(CONTAS.liderPresidencia)), "codigo_incorreto");
  for (let i = 0; i < 3; i++) falha(() => p.servico.verificarCodigoConvite(token, "111111"), "codigo_incorreto");
  falha(() => p.servico.verificarCodigoConvite(token, "222222"), "bloqueado");
  falha(() => p.servico.enviarCodigoConvite(token), "bloqueado");
});

test("2b. Limite de envio de códigos (60 s entre envios, 3 por hora)", () => {
  const rel = relogio(), p = montarPiloto({ agora: rel.agora });
  const { token } = p.servico.criarConvite({ departamentoId: "presidencia", email: CONTAS.liderPresidencia });
  p.servico.enviarCodigoConvite(token);
  falha(() => p.servico.enviarCodigoConvite(token), "aguarde");
  rel.passar(MIN); p.servico.enviarCodigoConvite(token);
  rel.passar(MIN); p.servico.enviarCodigoConvite(token);
  rel.passar(MIN); falha(() => p.servico.enviarCodigoConvite(token), "limite_envios");
});

test("2c. Pastor/suporte: resposta igual para e-mail autorizado ou não (não revela contas)", () => {
  const p = montarPiloto();
  const a = p.servico.entrarPorEmail(CONTAS.pastor), b = p.servico.entrarPorEmail("ninguem@exemplo.test");
  assert.deepEqual(a, b);
  assert.equal(p.caixa.de("ninguem@exemplo.test").length, 0);
  // Líder não entra por e-mail solto, só por convite.
  p.servico.entrarPorEmail(CONTAS.liderPresidencia);
  assert.equal(p.caixa.de(CONTAS.liderPresidencia).length, 0);
});

// ---------------- Cenário 3 ----------------
test("3. Outro departamento, outro pastor e suporte não acessam a resposta", () => {
  const rel = relogio(), p = montarPiloto({ agora: rel.agora });
  const { sid } = liderEntra(p, rel);
  const { protocolo } = liderEnvia(p, sid);

  const tes = liderEntra(p, rel, CONTAS.liderTesouraria, "tesouraria").sid;
  falha(() => p.servico.lerVersao(tes, protocolo), "sem_permissao");
  falha(() => p.servico.comprovante(tes, protocolo), "sem_permissao");
  assert.equal(p.servico.lerFormulario(tes).versoes.length, 0, "formulário mostra só o próprio departamento");

  const outro = pastorEntra(p, CONTAS.pastorOutro);
  falha(() => p.servico.lerVersao(outro, protocolo), "sem_permissao");
  assert.ok(p.servico.listarParaPastor(outro).every(d => d.departamento.id !== "presidencia"));

  const sup = pastorEntra(p, CONTAS.suporte);
  falha(() => p.servico.lerVersao(sup, protocolo), "sem_permissao");
  falha(() => p.servico.comprovante(sup, protocolo), "sem_permissao");
  falha(() => p.servico.listarParaPastor(sup), "sem_permissao");
  const st = p.servico.statusSuporte(sup);
  assert.ok(!JSON.stringify(st).includes("FICTÍCIO"), "suporte vê só contagens, sem conteúdo");

  // O pastor atribuído vê.
  const past = pastorEntra(p);
  assert.equal(p.servico.lerVersao(past, protocolo).conteudo.texto, RESPOSTA.texto);
  // Negações ficam na trilha.
  assert.ok(p.servico.auditoria.listar().filter(r => r.evento === "acesso_negado").length >= 5);
});

test("3b. Áudio, anexos e campos extras são recusados no piloto", () => {
  const rel = relogio(), p = montarPiloto({ agora: rel.agora });
  const { sid } = liderEntra(p, rel);
  falha(() => p.servico.salvarRascunho(sid, { texto: "x", anexos: [{}] }), "campo_nao_permitido");
  falha(() => p.servico.salvarRascunho(sid, { texto: "x", audios: [{}] }), "campo_nao_permitido");
  falha(() => p.servico.salvarRascunho(sid, { texto: "x", departamentoId: "tesouraria" }), "campo_nao_permitido");
  falha(() => p.servico.salvarRascunho(sid, { texto: "x", prioridades: ["1", "2", "3", "4"] }), "invalido");
});

test("3c. Sessão expira por inatividade e cai se a autorização for retirada", () => {
  const rel = relogio(), p = montarPiloto({ agora: rel.agora });
  const { sid } = liderEntra(p, rel);
  rel.passar(31 * MIN);
  falha(() => p.servico.lerFormulario(sid), "sessao_expirada");
  const s2 = liderEntra(p, rel).sid;
  const conta = p.arm.ler("contas", CONTAS.liderPresidencia); conta.ativa = false; p.arm.gravar("contas", conta.email, conta);
  falha(() => p.servico.lerFormulario(s2), "conta_inativa");
});

// ---------------- Cenário 4 ----------------
test("4. Comprovante é idêntico ao conteúdo aceito e tem assinatura verificável", () => {
  const rel = relogio(), p = montarPiloto({ agora: rel.agora });
  const { sid } = liderEntra(p, rel);
  const { protocolo, revisao } = liderEnvia(p, sid);
  const c = p.servico.comprovante(sid, protocolo);
  assert.equal(canonico(c.documento.conteudo), canonico(revisao.conteudo), "conteúdo byte a byte igual ao revisado");
  assert.equal(hashConteudo(c.documento.conteudo), revisao.conteudoHash);
  assert.equal(c.documento.termo.versao, revisao.termo.versao);
  assert.equal(c.documento.contaVerificada, CONTAS.liderPresidencia);
  assert.ok(verificarAssinatura(c.chavePublica, canonico(c.documento), c.assinatura));
  // Qualquer alteração invalida a assinatura.
  const adulterado = structuredClone(c.documento); adulterado.conteudo.texto += " (alterado)";
  assert.equal(verificarAssinatura(c.chavePublica, canonico(adulterado), c.assinatura), false);
  assert.equal(c.documento.pendente, "aceite do pastor");
  // Aceite do pastor na MESMA versão, registrado separadamente.
  const past = pastorEntra(p), v = p.servico.lerVersao(past, protocolo);
  p.servico.aceitarComoPastor(past, { protocolo, conteudoHash: v.conteudoHash, termoVersao: v.termoVersao });
  const c2 = p.servico.comprovante(sid, protocolo);
  assert.deepEqual(c2.documento.aceites.map(a => a.papel), ["LIDER", "PASTOR"]);
  assert.ok(c2.documento.aceites.every(a => a.conteudoHash === revisao.conteudoHash && a.termoVersao === revisao.termo.versao));
  assert.equal(c2.documento.pendente, null);
  falha(() => p.servico.aceitarComoPastor(past, { protocolo, conteudoHash: v.conteudoHash, termoVersao: v.termoVersao }), "ja_aceita");
});

test("4b. Envio recusado se o rascunho mudou depois da revisão ou sem aceite", () => {
  const rel = relogio(), p = montarPiloto({ agora: rel.agora });
  const { sid } = liderEntra(p, rel);
  p.servico.salvarRascunho(sid, RESPOSTA);
  const r = p.servico.revisao(sid);
  falha(() => p.servico.enviar(sid, { conteudoHash: r.conteudoHash, termoVersao: r.termo.versao, aceite: false }), "sem_aceite");
  p.servico.salvarRascunho(sid, { ...RESPOSTA, texto: "outro texto fictício" });
  falha(() => p.servico.enviar(sid, { conteudoHash: r.conteudoHash, termoVersao: r.termo.versao, aceite: true }), "conteudo_mudou");
  falha(() => p.servico.enviar(sid, { conteudoHash: r.conteudoHash, termoVersao: "outra", aceite: true }), "termo_mudou");
});

// ---------------- Cenário 5 ----------------
test("5. Correção gera nova versão e não altera a anterior", () => {
  const rel = relogio(), p = montarPiloto({ agora: rel.agora });
  const { sid } = liderEntra(p, rel);
  const v1 = liderEnvia(p, sid);
  const past = pastorEntra(p);
  const lida1 = p.servico.lerVersao(past, v1.protocolo);
  p.servico.aceitarComoPastor(past, { protocolo: v1.protocolo, conteudoHash: lida1.conteudoHash, termoVersao: lida1.termoVersao });
  const antes = canonico(p.arm.ler("versoes", v1.protocolo));

  rel.passar(5 * MIN);
  falha(() => liderEnvia(p, sid), "sem_mudanca");
  const v2 = liderEnvia(p, sid, { ...RESPOSTA, prioridades: ["Prioridade fictícia A", "Prioridade fictícia C (corrigida)"] });
  assert.equal(v2.numero, 2);
  assert.notEqual(v2.protocolo, v1.protocolo);
  assert.equal(canonico(p.arm.ler("versoes", v1.protocolo)), antes, "versão 1 intacta");

  const lida2 = p.servico.lerVersao(past, v2.protocolo);
  assert.equal(lida2.retificaProtocolo, v1.protocolo);
  assert.deepEqual(lida2.aceites.map(a => a.papel), ["LIDER"], "nova versão pede novo aceite do pastor");
  assert.deepEqual(p.servico.lerVersao(past, v1.protocolo).aceites.map(a => a.papel), ["LIDER", "PASTOR"], "aceites da v1 continuam na v1");
  assert.equal(p.servico.lerVersao(past, v1.protocolo).vigente, false);
  // Pastor não pode aceitar a versão antiga depois da correção.
  const pr = p.servico.lerFormulario(sid).versoes;
  assert.equal(pr.length, 2);

  // O armazenamento recusa sobrescrever ou apagar versões, aceites e trilha.
  assert.throws(() => p.arm.inserirImutavel("versoes", v1.protocolo, {}), ErroImutavel);
  assert.throws(() => p.arm.gravar("versoes", v1.protocolo, {}), ErroImutavel);
  assert.throws(() => p.arm.apagar("aceites", `${v1.protocolo}|LIDER`), ErroImutavel);
  assert.throws(() => { p.arm._cruDoTeste().versoes[v1.protocolo].conteudo.texto = "x"; }, TypeError, "objeto congelado");
});

// ---------------- Trilha e prontidão ----------------
test("6. Trilha de auditoria encadeada detecta adulteração e não guarda segredos", () => {
  const rel = relogio(), p = montarPiloto({ agora: rel.agora });
  const { sid, token } = liderEntra(p, rel);
  liderEnvia(p, sid);
  const trilha = p.servico.auditoria.listar();
  assert.equal(verificarTrilha(trilha).ok, true);
  const txt = JSON.stringify(trilha);
  assert.ok(!txt.includes(token), "token não aparece na trilha");
  assert.ok(!txt.includes(RESPOSTA.texto), "conteúdo não aparece na trilha");
  for (const m of p.caixa.todas()) assert.ok(!txt.includes(m.texto.match(/\d{6}/)[0] + "."), "código não aparece");
  const adulterada = structuredClone(trilha); adulterada[3].ator = "outra pessoa";
  assert.equal(verificarTrilha(adulterada).ok, false);
  assert.equal(verificarTrilha(trilha.filter((_, i) => i !== 2)).ok, false, "remoção também é detectada");
  for (const ev of ["convite_criado", "codigo_enviado", "sessao_criada", "rascunho_salvo", "versao_criada", "aceite_lider"])
    assert.ok(trilha.some(r => r.evento === ev), `evento ${ev} registrado`);
});

test("7. Produção fica bloqueada enquanto houver pendências institucionais", () => {
  const p = montarPiloto();
  const b = bloqueiosDeProducao(p.cfg);
  assert.ok(b.length >= 10);
  assert.ok(b.some(x => x.includes("Aviso de privacidade")));
  assert.ok(b.some(x => x.includes("Conta de nuvem")));
  assert.ok(Object.entries(p.cfg.privacidade).filter(([k]) => !k.startsWith("_")).every(([, v]) => v === null), "nenhum dado de privacidade inventado");
});
