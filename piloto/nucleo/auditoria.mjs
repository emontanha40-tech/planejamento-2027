// Trilha de auditoria encadeada: cada registro carrega o hash do anterior.
// Qualquer alteração ou remoção no meio da trilha quebra a cadeia e é detectada por verificarTrilha().
// Regra: a trilha nunca guarda conteúdo de resposta, código, token ou link — só metadados e hashes.
import { canonico, sha256 } from "./cripto.mjs";

const GENESE = "0".repeat(64);
const PROIBIDOS = /codigo|token|link|senha|texto|conteudo$/i;

export function criarAuditoria(arm, agora) {
  const chave = (n) => String(n).padStart(8, "0");
  const ultimo = () => {
    const todos = arm.listar("auditoria");
    return todos.length ? todos.reduce((a, b) => (a.seq > b.seq ? a : b)) : null;
  };

  return {
    registrar(evento, { ator = "anônimo", papel = null, departamentoId = null, ...detalhes } = {}) {
      for (const k of Object.keys(detalhes)) if (PROIBIDOS.test(k)) throw new Error(`Auditoria não pode registrar o campo "${k}".`);
      const u = ultimo();
      const reg = { seq: u ? u.seq + 1 : 1, em: agora().toISOString(), evento, ator, papel, departamentoId, detalhes, anteriorHash: u ? u.hash : GENESE };
      reg.hash = sha256(canonico(reg));
      arm.inserirImutavel("auditoria", chave(reg.seq), reg);
      return reg;
    },
    listar: () => arm.listar("auditoria").sort((a, b) => a.seq - b.seq),
  };
}

/** Recalcula a cadeia inteira. Devolve { ok, total, falhaEm }. */
export function verificarTrilha(registros) {
  let anterior = GENESE;
  const ord = [...registros].sort((a, b) => a.seq - b.seq);
  for (let i = 0; i < ord.length; i++) {
    const { hash, ...resto } = ord[i];
    if (ord[i].seq !== i + 1 || resto.anteriorHash !== anterior || sha256(canonico(resto)) !== hash)
      return { ok: false, total: ord.length, falhaEm: ord[i].seq ?? i + 1 };
    anterior = hash;
  }
  return { ok: true, total: ord.length, falhaEm: null, ultimoHash: anterior };
}
