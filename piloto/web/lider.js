import { $, esc, api, dataBR, blocoConteudo, blocoComprovante, baixarJSON } from "/comum.js";

// O token sai da barra de endereço assim que a página abre (não fica no histórico nem em capturas de tela).
const m = location.pathname.match(/^\/c\/([A-Za-z0-9_-]+)$/);
if (m) { sessionStorage.setItem("convite", m[1]); history.replaceState(null, "", "/c"); }
const token = sessionStorage.getItem("convite");

const telas = ["vEntrada", "vForm", "vRevisao", "vComprovante"];
const ver = (id) => { telas.forEach(t => $("#" + t).classList.toggle("oculto", t !== id)); scrollTo(0, 0); };
const msg = (el, t, tipo = "er") => { el.textContent = t || ""; el.className = "msg " + tipo; };
let form = null, revisao = null, comp = null, salvarTimer;

async function iniciar() {
  try { await api("GET", "/api/eu"); return abrirForm(); } catch {}
  if (!token) { ver("vEntrada"); $("#eDep").textContent = "Convite inválido"; $("#bCodigo").classList.add("oculto"); return; }
  try {
    const c = await api("POST", "/api/convite/abrir", { token });
    $("#eDep").textContent = c.departamento; $("#eMail").textContent = c.destinatario;
  } catch (e) { $("#eDep").textContent = "Convite indisponível"; $("#bCodigo").classList.add("oculto"); msg($("#eMsg"), e.message); }
  ver("vEntrada");
}

async function pedirCodigo() {
  try { const r = await api("POST", "/api/convite/codigo", { token }); $("#eCod").classList.remove("oculto"); $("#bCodigo").classList.add("oculto"); msg($("#eMsg"), `Código enviado para ${r.enviadoPara}.`, "ok"); $("#iCod").focus(); }
  catch (e) {
    // Se um código já foi enviado há pouco, deixa digitar o que chegou no e-mail.
    if (e.codigo === "aguarde" || e.codigo === "limite_envios") { $("#eCod").classList.remove("oculto"); $("#bCodigo").classList.add("oculto"); msg($("#eMsg"), e.message + " Se já recebeu um código, digite abaixo."); }
    else msg($("#eMsg"), e.message);
  }
}
$("#bCodigo").onclick = pedirCodigo; $("#bReenviar").onclick = pedirCodigo;
$("#bEntrar").onclick = async () => {
  try { await api("POST", "/api/convite/verificar", { token, codigo: $("#iCod").value.trim() }); await abrirForm(); }
  catch (e) { msg($("#eMsg"), e.message); $("#iCod").select(); }
};
$("#iCod").addEventListener("keydown", e => { if (e.key === "Enter") $("#bEntrar").click(); });

async function abrirForm() {
  form = await api("GET", "/api/formulario");
  $("#fDep").textContent = form.departamento.nome; $("#fConta").textContent = form.conta;
  $("#iTexto").value = form.rascunho.texto || "";
  document.querySelectorAll(".pri").forEach((el, i) => { el.value = form.rascunho.prioridades[i] || ""; });
  listarVersoes();
  const priv = await api("GET", "/api/privacidade");
  const pend = Object.entries(priv).filter(([k, v]) => !k.startsWith("_") && v === null).length;
  $("#fPriv").textContent = pend ? `Aviso de privacidade: aguardando confirmação da ANP (${pend} itens). Por isso este piloto aceita apenas texto fictício.` : "";
  ver("vForm");
}
function listarVersoes() {
  const vs = form.versoes;
  $("#fVersoes").classList.toggle("oculto", !vs.length);
  $("#fVersoes").innerHTML = `<h3>Suas versões registradas</h3>` + vs.slice().reverse().map((v, i) => `<div class="ver"><div><b>Versão ${v.numero}</b>${i === 0 ? ' <span class="st">vigente</span>' : ""}
    <small>${esc(v.protocolo)} · ${dataBR(v.criadaEm)}</small><small>Pastor: ${v.aceitePastor ? "aceitou em " + dataBR(v.aceitePastor) : "aguardando aceite"}</small></div>
    <button class="sec" data-comp="${esc(v.protocolo)}">Comprovante</button></div>`).join("")
    + (vs.length ? `<p class="aviso">Para corrigir, edite acima e envie de novo. Será criada uma nova versão; as anteriores ficam guardadas sem alteração.</p>` : "");
}
$("#fVersoes").addEventListener("click", e => { const b = e.target.closest("[data-comp]"); if (b) abrirComprovante(b.dataset.comp); });

const conteudoTela = () => ({ texto: $("#iTexto").value, prioridades: [...document.querySelectorAll(".pri")].map(x => x.value) });
async function salvar() { await api("PUT", "/api/rascunho", conteudoTela()); msg($("#fSalvo"), "Rascunho salvo.", "ok"); }
document.addEventListener("input", e => { if (e.target.closest("#vForm")) { clearTimeout(salvarTimer); msg($("#fSalvo"), ""); salvarTimer = setTimeout(() => salvar().catch(er => msg($("#fSalvo"), er.message)), 700); } });

$("#bRevisar").onclick = async () => {
  try {
    clearTimeout(salvarTimer); await salvar();
    revisao = await api("GET", "/api/revisao");
    $("#rTit").textContent = revisao.retificacao ? `Revise a versão ${revisao.proximaVersao} (correção)` : "Revise antes de enviar";
    $("#rConteudo").innerHTML = blocoConteudo(revisao.conteudo) + `<p class="nota mono">Hash do conteúdo: ${esc(revisao.conteudoHash)}</p>`;
    $("#rTermoV").textContent = revisao.termo.versao; $("#rTermo").textContent = revisao.termo.texto;
    $("#rAceite").checked = false; $("#bEnviar").disabled = true; msg($("#rMsg"), "");
    ver("vRevisao");
  } catch (e) { msg($("#fSalvo"), e.message); }
};
$("#rAceite").onchange = () => { $("#bEnviar").disabled = !$("#rAceite").checked; };
$("#bVoltar").onclick = () => ver("vForm");
$("#bEnviar").onclick = async () => {
  $("#bEnviar").disabled = true;
  try {
    const r = await api("POST", "/api/enviar", { conteudoHash: revisao.conteudoHash, termoVersao: revisao.termo.versao, aceite: true });
    form = await api("GET", "/api/formulario"); listarVersoes();
    await abrirComprovante(r.protocolo);
  } catch (e) { msg($("#rMsg"), e.message); $("#bEnviar").disabled = false; }
};
async function abrirComprovante(protocolo) {
  comp = await api("GET", "/api/comprovante/" + encodeURIComponent(protocolo));
  $("#cDoc").innerHTML = blocoComprovante(comp); ver("vComprovante");
}
$("#bBaixar").onclick = () => baixarJSON(`comprovante-${comp.documento.protocolo}.json`, comp);
$("#bVoltarForm").onclick = () => ver("vForm");
$("#bSair").onclick = async () => { await api("POST", "/api/sair"); sessionStorage.removeItem("convite"); location.replace("/c"); };

iniciar();
