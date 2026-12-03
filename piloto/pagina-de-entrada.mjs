// Na branch do piloto, o endereço da Amplify só leva ao ambiente de teste (o app principal não é publicado aqui).
import fs from "node:fs";
const url = JSON.parse(fs.readFileSync("amplify_outputs.json", "utf8")).custom.pilotoUrl.replace(/\/$/, "");
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync("dist/index.html", `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${url}/dev/caixa"><title>Piloto Etapa 1</title></head><body style="font:16px system-ui;padding:24px"><p>Ambiente de teste do piloto (dados fictícios).</p><p><a href="${url}/dev/caixa">Abrir o piloto</a></p></body></html>`);
console.log("Página de entrada do piloto →", url);
