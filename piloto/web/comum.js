export const $ = (s, el = document) => el.querySelector(s);
export const esc = (t) => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export async function api(metodo, rota, corpo) {
  const r = await fetch(rota, { method: metodo, credentials: "same-origin", headers: { "Content-Type": "application/json", "X-Piloto": "1" }, body: corpo ? JSON.stringify(corpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.erro || "Falha na comunicação."); e.status = r.status; e.codigo = j.codigo; throw e; }
  return j;
}
export const dataBR = (iso) => iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
export const curto = (h) => String(h || "").slice(0, 12);
export function baixarJSON(nome, obj) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }));
  a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function blocoConteudo(c) {
  return `<div class="ct"><p class="lb">Departamento</p><p>${esc(c.departamento)}</p>
    <p class="lb">Resposta</p><p class="tx">${esc(c.texto) || "<i>—</i>"}</p>
    <p class="lb">Prioridades</p>${c.prioridades.length ? `<ol>${c.prioridades.map(p => `<li>${esc(p)}</li>`).join("")}</ol>` : "<p><i>—</i></p>"}</div>`;
}
export function blocoComprovante(c) {
  const d = c.documento;
  return `<div class="cp">
    <p class="tag">Comprovante · ${esc(d.ambiente)}</p>
    <h3>Protocolo ${esc(d.protocolo)}</h3>
    <dl>
      <dt>Versão</dt><dd>${d.versao}${d.retificaProtocolo ? ` · corrige ${esc(d.retificaProtocolo)}` : ""}</dd>
      <dt>Departamento</dt><dd>${esc(d.departamento.nome)}</dd>
      <dt>Conta verificada</dt><dd>${esc(d.contaVerificada)}</dd>
      <dt>Registrada em</dt><dd>${dataBR(d.registradaEm)}</dd>
      <dt>Termo</dt><dd>${esc(d.termo.versao)} · ${curto(d.termo.hash)}</dd>
      <dt>Hash do conteúdo</dt><dd class="mono">${esc(d.conteudoHash)}</dd>
      ${d.aceites.map(a => `<dt>Aceite ${a.papel === "LIDER" ? "do líder" : "do pastor"}</dt><dd>${esc(a.conta)} · ${dataBR(a.em)}</dd>`).join("")}
      ${d.pendente ? `<dt>Pendente</dt><dd>${esc(d.pendente)}</dd>` : ""}
    </dl>
    ${blocoConteudo(d.conteudo)}
    <p class="nota">${esc(d.natureza)}</p>
    <p class="nota mono">Assinatura ${esc(d.chave.algoritmo)} · chave ${esc(d.chave.impressao)}</p>
  </div>`;
}
