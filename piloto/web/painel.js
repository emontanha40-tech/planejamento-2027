import { $, esc, api, dataBR, blocoConteudo } from "/comum.js";
const telas = ["vLogin", "vPastor", "vVersao", "vSuporte"];
const ver = (id) => { telas.forEach(t => $("#" + t).classList.toggle("oculto", t !== id)); scrollTo(0, 0); };
const msg = (el, t, tipo = "er") => { el.textContent = t || ""; el.className = "msg " + tipo; };
let atual = null;

async function iniciar() {
  try { const eu = await api("GET", "/api/eu"); return eu.papel === "SUPORTE" ? suporte() : eu.papel === "PASTOR" ? pastor(eu) : ver("vLogin"); }
  catch { ver("vLogin"); }
}
$("#bPedir").onclick = async () => { const r = await api("POST", "/api/entrar", { email: $("#iEmail").value }); $("#lCod").classList.remove("oculto"); msg($("#lMsg"), r.mensagem, "ok"); };
$("#bEntrar").onclick = async () => {
  try { await api("POST", "/api/entrar/verificar", { email: $("#iEmail").value, codigo: $("#iCod").value.trim() }); iniciar(); }
  catch (e) { msg($("#lMsg"), e.message); }
};
document.addEventListener("click", async e => { if (e.target.closest("[data-sair]")) { await api("POST", "/api/sair"); location.reload(); } });

async function pastor(eu) {
  $("#pConta").textContent = eu ? eu.email : $("#pConta").textContent;
  const deps = await api("GET", "/api/pastor");
  $("#pLista").innerHTML = deps.map(d => `<div class="card"><h3>${esc(d.departamento.nome)}</h3>${d.versoes.length ? d.versoes.slice().reverse().map((v, i) => `<div class="ver"><div><b>Versão ${v.numero}</b> ${i === 0 ? '<span class="st">vigente</span>' : ""}
    <small>${esc(v.protocolo)} · ${dataBR(v.criadaEm)}</small><small>${v.aceitePastor ? "Você aceitou em " + dataBR(v.aceitePastor) : "Aguardando seu aceite"}</small></div>
    <button class="sec" data-v="${esc(v.protocolo)}">Abrir</button></div>`).join("") : '<p class="sub">Ainda sem resposta.</p>'}</div>`).join("");
  ver("vPastor");
}
$("#pLista").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) abrirVersao(b.dataset.v); });

async function abrirVersao(protocolo) {
  atual = await api("GET", "/api/versao/" + encodeURIComponent(protocolo));
  $("#vTit").textContent = `${atual.conteudo.departamento} · versão ${atual.numero}`;
  $("#vSub").textContent = `${atual.protocolo} · enviada por ${atual.autor} em ${dataBR(atual.criadaEm)}${atual.retificaProtocolo ? " · corrige " + atual.retificaProtocolo : ""}`;
  $("#vConteudo").innerHTML = blocoConteudo(atual.conteudo) + `<p class="nota mono">Hash: ${esc(atual.conteudoHash)} · termo ${esc(atual.termoVersao)}</p>`;
  const ap = atual.aceites.find(a => a.papel === "PASTOR"), al = atual.aceites.find(a => a.papel === "LIDER");
  $("#vAceite").innerHTML = `<h3>Aceites desta versão</h3><p>Líder: ${al ? esc(al.conta) + " · " + dataBR(al.em) : "—"}</p><p>Pastor: ${ap ? esc(ap.conta) + " · " + dataBR(ap.em) : "pendente"}</p>`
    + (!ap && atual.vigente ? `<label class="check"><input type="checkbox" id="aOk"> Li esta versão completa e registro meu aceite no termo ${esc(atual.termoVersao)}.</label><button id="bAceitar" disabled>Registrar meu aceite</button><p id="aMsg" class="msg"></p>` : "")
    + (!atual.vigente ? `<p class="aviso">Esta versão foi corrigida por uma mais nova. O aceite deve ser feito na versão vigente.</p>` : "");
  ver("vVersao");
}
$("#vAceite").addEventListener("change", e => { if (e.target.id === "aOk") $("#bAceitar").disabled = !e.target.checked; });
$("#vAceite").addEventListener("click", async e => {
  if (e.target.id !== "bAceitar") return;
  try { await api("POST", "/api/pastor/aceitar", { protocolo: atual.protocolo, conteudoHash: atual.conteudoHash, termoVersao: atual.termoVersao }); abrirVersao(atual.protocolo); }
  catch (er) { msg($("#aMsg"), er.message); }
});
$("#bVolta").onclick = () => pastor();

async function suporte() {
  const s = await api("GET", "/api/suporte"), b = await api("GET", "/api/prontidao");
  $("#sTab").innerHTML = `<tr><th>Departamento</th><th>Convites</th><th>Versões</th></tr>` + s.map(x => `<tr><td>${esc(x.departamento)}</td><td>${x.convites}</td><td>${x.versoesRegistradas}</td></tr>`).join("");
  $("#sBloq").innerHTML = b.bloqueios.map(x => `<li>${esc(x)}</li>`).join("");
  ver("vSuporte");
}
iniciar();
