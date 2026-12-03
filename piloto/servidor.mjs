// Servidor LOCAL do piloto (Etapa 1). Escuta só em 127.0.0.1.
// Uso: npm run piloto   →   http://localhost:4317
import http from "node:http";
import { fileURLToPath } from "node:url";
import { montarPiloto, convitesDeDemonstracao } from "./nucleo/semente.mjs";
import { bloqueiosDeProducao } from "./nucleo/config.mjs";
import { criarTratador } from "./app.mjs";

export function criarApp({ porta = Number(process.env.PORTA || 4317) } = {}) {
  const BASE = `http://localhost:${porta}`;
  const p = montarPiloto({ urlBase: BASE });
  if (process.argv.includes("--producao")) {
    console.error("\nPRODUÇÃO BLOQUEADA. Pendências:\n- " + bloqueiosDeProducao(p.cfg).join("\n- ") + "\n");
    process.exit(2);
  }
  const tratar = criarTratador();
  return http.createServer((req, res) => {
    let corpo = "";
    req.on("data", d => { corpo += d; if (corpo.length > 40_000) req.destroy(); });
    req.on("end", () => {
      const r = tratar({ metodo: req.method, caminho: req.url, cabecalhos: req.headers, corpo, ip: req.socket.remoteAddress || "?", base: BASE }, p);
      res.writeHead(r.status, { ...r.cabecalhos, ...(r.cookies.length ? { "Set-Cookie": r.cookies } : {}) });
      res.end(r.corpo);
    });
  }).on("listening", () => {
    console.log(`\nPILOTO · Etapa 1 · somente dados fictícios · ${BASE}\n`);
    console.log(`Caixa de e-mail simulada: ${BASE}/dev/caixa`);
    console.log(`Painel (pastor/suporte):   ${BASE}/painel`);
    for (const c of convitesDeDemonstracao(p)) console.log(`Convite ${c.departamento} → ${c.para}\n  ${BASE}/c/${c.token}`);
    console.log("");
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) criarApp().listen(Number(process.env.PORTA || 4317), "127.0.0.1");
