// Junta páginas, configuração e termos num único módulo, para o servidor rodar igual no computador e na AWS (Lambda).
// Rodar sempre que mudar algo em web/ ou config/:  npm run piloto:embutir
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const DIR = path.dirname(fileURLToPath(import.meta.url));
const ler = (p) => fs.readFileSync(path.join(DIR, p), "utf8");
const web = Object.fromEntries(fs.readdirSync(path.join(DIR, "web")).sort().map(f => [f, ler("web/" + f)]));
const termos = Object.fromEntries(fs.readdirSync(path.join(DIR, "config/termos")).sort().map(f => [f.replace(/\.md$/, ""), ler("config/termos/" + f)]));
const saida = `// GERADO por gerar-embutidos.mjs — não editar à mão.
export const web = ${JSON.stringify(web)};
export const termos = ${JSON.stringify(termos)};
export const piloto = ${ler("config/piloto.json").trim()};
export const privacidade = ${ler("config/privacidade.json").trim()};
`;
const destino = path.join(DIR, "embutidos.mjs");
if (process.argv.includes("--conferir")) {
  if (!fs.existsSync(destino) || fs.readFileSync(destino, "utf8") !== saida) { console.error("embutidos.mjs desatualizado: rode npm run piloto:embutir"); process.exit(1); }
  console.log("embutidos.mjs em dia.");
} else { fs.writeFileSync(destino, saida); console.log("embutidos.mjs gerado."); }
