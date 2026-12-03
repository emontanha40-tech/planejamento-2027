// Carrega configuração, termo vigente e aviso de privacidade; lista os bloqueios de produção.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sha256 } from "./cripto.mjs";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "config");
const json = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8"));

export function carregarConfig() {
  const piloto = json("piloto.json"), privacidade = json("privacidade.json");
  const texto = fs.readFileSync(path.join(DIR, "termos", piloto.termoVigente + ".md"), "utf8");
  return { piloto, privacidade, termo: { versao: piloto.termoVigente, texto, hash: sha256(texto) } };
}

/** Tudo o que impede produção. Lista vazia = pronto para homologar (não é aprovação automática). */
export function bloqueiosDeProducao({ piloto, privacidade, termo }) {
  const b = [];
  const ci = piloto.controleInstitucional;
  if (!ci.entidadeIndicadaPelaANP) b.push("Entidade indicada pela ANP para controlar dados e nuvem ainda não definida.");
  if (!ci.contaDeNuvemDaEntidade) b.push("Conta de nuvem sob controle da entidade não demonstrada (hoje o app roda na conta pessoal do pastor).");
  if (!ci.chavesKmsDaEntidade) b.push("Chaves de criptografia e de assinatura não estão em KMS da entidade.");
  if (!ci.backupsSobControleDaEntidade) b.push("Backups não estão sob controle da entidade.");
  if (!ci.permissoesDeNuvemRevisadas) b.push("Permissões de nuvem (IAM) não revisadas pela entidade.");
  if (!ci.acessoDeEmpresaEDesenvolvedorRemovido) b.push("Acesso de empresa/desenvolvedor aos dados ainda não removido e comprovado.");
  const faltam = Object.entries(privacidade).filter(([k, v]) => !k.startsWith("_") && (v === null || v === "")).map(([k]) => k);
  if (faltam.length) b.push(`Aviso de privacidade sem confirmação da ANP: ${faltam.join(", ")}.`);
  if (termo.texto.startsWith("MINUTA")) b.push("Termo ainda é minuta; falta texto aprovado pela ANP.");
  if (piloto.envioDeEmail === "caixa-local") b.push("Envio de e-mail é simulado (caixa local); falta provedor (ex.: SES) com domínio institucional verificado.");
  if (piloto.assinaturaDoComprovante === "chave-local-ed25519") b.push("Comprovante assinado com chave local do piloto; falta chave no KMS da entidade.");
  if (!piloto.carimboDeTempoExterno) b.push("Sem carimbo de tempo externo nem registro fora do banco; a integridade hoje depende do próprio servidor.");
  if (!piloto.rotaPublicaLegadaDesativada) b.push("Rota pública atual (Resposta: visitante pode criar) ainda existe; precisa ser desativada para a Etapa 1 antes de produção.");
  if (piloto.dadosFicticiosSomente) b.push("Ambiente configurado como piloto (somente dados fictícios).");
  return b;
}
