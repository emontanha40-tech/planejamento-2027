# STATUS ATUAL — Planejamento 2027

_Atualizado em 05/12/2026._

## Concluído
- **05/12** Removido o cartão "Studio Visual Pro" do painel (`src/main.js`, `index.html`).
- **05/12** Botão SVP da barra do Estúdio aparece só no Ambiente do Desenvolvedor (`#dev`) (`src/main.js`).
- **05/12** RCA: bloco **Gerar login** (lista os acessos ativos, envia o link `/#equipe` pelo WhatsApp ou copia a mensagem; registra na Auditoria).
- **05/12** **Área da Equipe** (`/#equipe`): a pessoa autorizada cria a própria conta; a função `meu-acesso` confere a autorização do RCA a cada entrada (revogado/vencido/não autorizado não entra). Mostra dados do acesso, Termo LGPD e Sistemas oficiais.
- **05/12** Regras do Assessor de Programação trazidas para o projeto (`CLAUDE.md`), mais `MAPA.md` e este arquivo.

## Falta fazer / pendências
- Confirmar no celular o deploy da Área da Equipe (back-end novo) e testar o fluxo completo com a conta da Tainá.
- Revogação só barra quem já está com o app aberto na próxima abertura (não derruba a sessão na hora).
- Revisar as telas pela Constituição de Design & Motion, em fatias (header glass, revelação ao rolar, `prefers-reduced-motion`, contraste WCAG AA).
- Ramos antigos no GitHub (`assessor-de-planejamento`, `motor-svp`, `motor-svp-v2`, `multi-pastor`, `piloto-seguranca-etapa1`): decidir se ainda servem.

## Arquivos principais
`index.html`, `src/main.js`, `amplify/data/resource.ts`, `amplify/backend.ts`, `amplify/functions/meu-acesso/`.
