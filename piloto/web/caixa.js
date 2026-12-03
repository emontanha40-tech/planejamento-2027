import { $, esc, api, dataBR } from "/comum.js";
async function carregar() {
  const c = await api("GET", "/dev/api/convites"), m = await api("GET", "/dev/api/caixa");
  $("#conv").innerHTML = c.map(x => `<p><b>${esc(x.departamento)}</b> → ${esc(x.para)}<br><a href="${esc(x.link)}" target="_blank">abrir convite</a></p>`).join("");
  $("#msgs").innerHTML = m.mensagens.length ? m.mensagens.map(x => `<div class="mail"><b>Para: ${esc(x.para)}</b> <small>${dataBR(x.em)}</small><pre>${esc(x.texto)}</pre></div>`).join("") : '<p class="sub">Nenhuma mensagem ainda.</p>';
}
$("#bAtu").onclick = carregar; carregar(); setInterval(carregar, 3000);
