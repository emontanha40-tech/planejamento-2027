// Funções criptográficas do piloto. Só usa o módulo nativo "node:crypto".
import crypto from "node:crypto";

/** Token aleatório seguro, em base64url (padrão: 32 bytes = 256 bits). */
export const tokenAleatorio = (bytes = 32) => crypto.randomBytes(bytes).toString("base64url");

/** Código numérico de 6 dígitos, uniforme (sem viés de módulo). */
export const codigoNumerico = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");

export const sha256 = (txt) => crypto.createHash("sha256").update(String(txt), "utf8").digest("hex");

/** HMAC com o segredo do servidor: guardamos só o resultado, nunca o token ou o código. */
export const hmac = (segredo, txt) => crypto.createHmac("sha256", segredo).update(String(txt), "utf8").digest("hex");

/** Comparação em tempo constante (evita descobrir o código pelo tempo de resposta). */
export function iguaisSeguro(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/**
 * JSON canônico: chaves em ordem alfabética, sem espaços.
 * O mesmo conteúdo sempre gera os mesmos bytes, então o hash é reproduzível.
 */
export function canonico(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonico).join(",") + "]";
  return "{" + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ":" + canonico(v[k])).join(",") + "}";
}

export const hashConteudo = (obj) => sha256(canonico(obj));

/** Par de chaves Ed25519 do piloto. Em produção: chave assimétrica no KMS da entidade indicada pela ANP. */
export const gerarParDeChaves = () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
  return {
    publica: publicKey.export({ type: "spki", format: "pem" }),
    privada: privateKey.export({ type: "pkcs8", format: "pem" }),
  };
};

export const assinar = (privadaPem, txt) =>
  crypto.sign(null, Buffer.from(txt, "utf8"), crypto.createPrivateKey(privadaPem)).toString("base64");

export function verificarAssinatura(publicaPem, txt, assinaturaB64) {
  try {
    return crypto.verify(null, Buffer.from(txt, "utf8"), crypto.createPublicKey(publicaPem), Buffer.from(assinaturaB64, "base64"));
  } catch { return false; }
}

export const impressaoDaChave = (publicaPem) => sha256(publicaPem).slice(0, 16);
