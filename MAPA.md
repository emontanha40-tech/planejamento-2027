# MAPA — Planejamento 2027 · Distrito de Ivaiporã

**Resumo:** app (PWA) do Pr. Eduardo Montanha para o planejamento 2027 do distrito: escuta dos departamentos da ANP, painel do pastor, Ambiente do Desenvolvedor, RCA (controle de acessos) e Área da Equipe.
**Hospedagem:** AWS Amplify Gen 2 (Cognito, AppSync/DynamoDB, S3, Lambda, Secrets Manager). Publica a partir do ramo `main`.

## Entradas (links)
| Link | Quem | Login |
|---|---|---|
| `/#id-do-departamento` (ex.: `#mulher`) | líderes dos departamentos | sem login |
| `/` ou `/#painel` | Pr. Eduardo | grupo ADMIN |
| `/#dev` | Ambiente do Desenvolvedor (Estúdio, Motor SVP) | grupo DEV |
| `/#rca` | RCA · Regularização e Controle de Acessos | grupo RCA |
| `/#equipe` | Área da Equipe (quem o RCA autorizou) | conta própria + autorização ativa no RCA |

## Estrutura
- `index.html` — todo o HTML e CSS das telas (`vHome`, `vForm`, `vPainel`, `vLock`, `vRca`, `vEquipe`, `vAgenda`, `vPlano`).
- `src/main.js` — toda a lógica do front-end (login, painel, Estúdio/Motor SVP, LGPD, RCA, Área da Equipe, engenharia de blocos).
- `src/distritos.js`, `src/itinerarios.js` — dados fixos da ANP (distritos, igrejas, itinerário 1º semestre).
- `public/` — imagens, ícones, manifestos do PWA, artes do carrossel (`destaques/`), logos das ferramentas.
- `amplify/`
  - `auth/` — Cognito, grupos ADMIN/DEV/RCA, dono fixo por ambiente (`donos.ts`), gatilhos pós-cadastro e pós-login.
  - `data/resource.ts` — modelos (Resposta, Plano, Layout, Autorizacao, Auditoria, Aceite, Visita, Config, Cruzamento, Rodada) e consultas (`cofreSistemas`, `motorSvp`, `meuAcesso`).
  - `functions/` — `cofre-sistemas` (senhas dos sistemas oficiais no cofre), `motor-svp` (IA do Estúdio), `meu-acesso` (confere a autorização da Equipe).
  - `storage/` — anexos no S3.
  - `backend.ts` — política de senha, validade do login, permissões das funções.
- `amplify.yml` — build no Amplify (só reconstrói o back-end se `amplify/` ou `package.json` mudarem).

## Regras
Ver `CLAUDE.md`.
