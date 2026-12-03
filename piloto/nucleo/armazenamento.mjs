// Armazenamento do piloto (memória, com gravação opcional em arquivo local).
// Coleções IMUTÁVEIS só aceitam inserção: não existe operação de atualizar nem apagar.
// Em produção, o mesmo contrato vira tabelas DynamoDB com política IAM sem UpdateItem/DeleteItem
// nas tabelas imutáveis e, idealmente, um registro externo (ver HOMOLOGACAO.md).
import fs from "node:fs";

export const IMUTAVEIS = new Set(["versoes", "aceites", "auditoria", "comprovantes"]);
const MUTAVEIS = new Set(["contas", "departamentos", "convites", "codigos", "sessoes", "rascunhos", "limites", "config", "caixa", "devconvites"]);

const congelar = (o) => {
  if (o && typeof o === "object") { Object.values(o).forEach(congelar); Object.freeze(o); }
  return o;
};

export class ErroImutavel extends Error {}

/**
 * inicial: dados já carregados (ex.: do DynamoDB). aoGravar(op): recebe cada alteração
 * { tipo: "gravar" | "apagar" | "inserir", c, chave, valor } para ser persistida fora da memória.
 */
export function criarArmazenamento({ arquivo, inicial, aoGravar = () => {} } = {}) {
  let dados = inicial ? structuredClone(inicial) : {};
  if (!inicial && arquivo && fs.existsSync(arquivo)) dados = JSON.parse(fs.readFileSync(arquivo, "utf8"));
  for (const c of [...IMUTAVEIS, ...MUTAVEIS]) dados[c] ??= {};
  for (const c of IMUTAVEIS) Object.values(dados[c]).forEach(congelar);

  const persistir = () => { if (arquivo) fs.writeFileSync(arquivo, JSON.stringify(dados), { mode: 0o600 }); };
  const col = (c) => { if (!dados[c]) throw new Error(`Coleção desconhecida: ${c}`); return dados[c]; };

  return {
    ler: (c, chave) => { const v = col(c)[chave]; return v === undefined ? null : structuredClone(v); },
    listar: (c, filtro = () => true) => Object.values(col(c)).filter(filtro).map(v => structuredClone(v)),

    /** Só para coleções mutáveis (rascunho, sessão, convite...). */
    gravar(c, chave, valor) {
      if (IMUTAVEIS.has(c)) throw new ErroImutavel(`"${c}" é somente inserção.`);
      col(c)[chave] = structuredClone(valor); persistir(); aoGravar({ tipo: "gravar", c, chave, valor: structuredClone(valor) });
    },
    apagar(c, chave) {
      if (IMUTAVEIS.has(c)) throw new ErroImutavel(`"${c}" não permite exclusão.`);
      delete col(c)[chave]; persistir(); aoGravar({ tipo: "apagar", c, chave });
    },

    /** Inserção única: se a chave já existe, recusa (nada é sobrescrito). */
    inserirImutavel(c, chave, valor) {
      if (!IMUTAVEIS.has(c)) throw new Error(`"${c}" não é coleção imutável.`);
      if (Object.hasOwn(col(c), chave)) throw new ErroImutavel(`Registro ${c}/${chave} já existe e não pode ser sobrescrito.`);
      col(c)[chave] = congelar(structuredClone(valor)); persistir(); aoGravar({ tipo: "inserir", c, chave, valor: structuredClone(valor) });
    },

    /** Apenas para testes de adulteração: devolve a referência interna. */
    _cruDoTeste: () => dados,
  };
}
