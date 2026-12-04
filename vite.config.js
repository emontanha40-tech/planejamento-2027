import { defineConfig } from "vite";

// Cada publicação ganha um número de versão. O app compara com /version.json
// e se atualiza sozinho quando há versão nova (inclusive o ícone na tela de início).
const VERSAO = String(Date.now());

export default defineConfig({
  define: { __VERSAO__: JSON.stringify(VERSAO) },
  plugins: [{
    name: "versao-do-app",
    generateBundle() { this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ v: VERSAO }) }); }
  }]
});
