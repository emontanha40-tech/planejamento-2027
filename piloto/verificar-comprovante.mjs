// Confere um comprovante baixado, sem depender do servidor.
// Uso: node piloto/verificar-comprovante.mjs comprovante-XXXX.json
import fs from "node:fs";
import { canonico, hashConteudo, verificarAssinatura, impressaoDaChave } from "./nucleo/cripto.mjs";

const arq = process.argv[2];
if (!arq) { console.error("Informe o arquivo do comprovante."); process.exit(1); }
const c = JSON.parse(fs.readFileSync(arq, "utf8"));
const assinaturaOk = verificarAssinatura(c.chavePublica, canonico(c.documento), c.assinatura);
const conteudoOk = hashConteudo(c.documento.conteudo) === c.documento.conteudoHash;
const chaveOk = impressaoDaChave(c.chavePublica) === c.documento.chave.impressao;
const aceitesOk = c.documento.aceites.every(a => a.conteudoHash === c.documento.conteudoHash && a.termoVersao === c.documento.termo.versao);
console.log(`Protocolo ${c.documento.protocolo}`);
console.log(`Assinatura do documento .......... ${assinaturaOk ? "OK" : "FALHOU"}`);
console.log(`Conteúdo confere com o hash ....... ${conteudoOk ? "OK" : "FALHOU"}`);
console.log(`Aceites ligados a esta versão ..... ${aceitesOk ? "OK" : "FALHOU"}`);
console.log(`Impressão da chave ................ ${chaveOk ? "OK" : "FALHOU"} (${c.documento.chave.impressao})`);
console.log("Atenção: confira a impressão da chave com a publicada oficialmente. Isto não é assinatura certificada ICP-Brasil.");
process.exit(assinaturaOk && conteudoOk && chaveOk && aceitesOk ? 0 : 3);
