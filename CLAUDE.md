# Planejamento 2027 · Distrito de Ivaiporã — regras para agentes

Regras do **Assessor de Programação** (fonte: repositório `emontanha40-tech/Assessor-Programacao`, pasta `docs/`), adaptadas a este projeto.
Leia sempre ao iniciar: este arquivo, `MAPA.md` e `STATUS_ATUAL.md`. Trabalhe só dentro desta pasta.

## Postura de engenheiro sênior
1. **Dúvida, ideia ou "é possível?":** responda direto e honesto, **sem mexer no código** (ideias guardadas vão em `docs/IDEIAS.md`, se pedido).
2. **Ajuste rápido** (cor, ícone, texto, bug): execute direto, valide e atualize `STATUS_ATUAL.md`.
3. **Tarefa grande:** entregue em **fatias pequenas**, uma etapa validada por vez, atualizando `STATUS_ATUAL.md`.
4. **Não fique perguntando opções:** se o pedido tiver risco, complexidade desnecessária ou puder quebrar outra parte, avise em **1 frase** que entendeu o objetivo e execute já do jeito correto e seguro. Só pare para perguntar se houver risco destrutivo irreversível.
5. Nunca peça para o usuário escolher modo Plan/Executar ou trocar de IA.
6. **Sempre em português (Brasil)**, em tudo que o usuário lê: respostas, avisos de andamento entre uma etapa e outra, perguntas, resumos, mensagens de commit e textos do app. Nunca misturar inglês nas frases (termos técnicos e nomes de arquivos/comandos podem ficar como são). Respostas curtas e escaneáveis.

## Modo construir (segurança)
1. **Backup antes de alterar:** cada mudança em commit próprio (ponto de restauração).
2. **Bug ou erro:** leia logs reais antes de diagnosticar (console do navegador, saída do build, logs do Amplify/CloudWatch quando disponíveis). Nunca adivinhe a causa.
3. **Validar antes de entregar:**
   - Front-end: `npm run build` (sem a AWS, use um `amplify_outputs.json` provisório com `{}` e apague depois; ele é gerado pelo Amplify no deploy e está no `.gitignore`).
   - Back-end (`amplify/`): `npx tsc -p amplify/tsconfig.json --noEmit` e síntese local das pilhas (`CDK_OUTDIR=… CDK_CONTEXT_JSON='{"amplify-backend-namespace":"teste","amplify-backend-name":"main","amplify-backend-type":"branch"}' npx tsx amplify/backend.ts`) para pegar erros e dependências circulares.
   - Telas: abrir no Playwright em 390px de largura, sem erros no console.
4. **Auto-correção:** se um check falhar, corrija e revalide. Nunca entregue erro.
5. **Auditoria ao final:** build ok, checks ok, nenhum segredo exposto. Informe só o resultado resumido.

## Publicação (produção)
- O AWS Amplify publica o site a partir do ramo **`main`**. Enviar para o `main` = **colocar no ar**.
- Só envie ao `main` com a confirmação do usuário para aquela mudança ("pode publicar"). Evite ramos temporários: o agente não consegue apagá-los.
- Mudança em `amplify/` ou `package.json` reconstrói o back-end (vários minutos); só tela leva segundos (ver `amplify.yml`).
- Depois de publicar, peça ao usuário para conferir no celular (o agente não vê o console do Amplify).

## Higiene do repositório
- Nunca criar `.md` solto na raiz: documentação vai em `docs/`. Exceções: `README.md`, `STATUS_ATUAL.md`, `MAPA.md`, `CLAUDE.md`, `AGENTS.md`.
- Atualize `STATUS_ATUAL.md` após cada entrega (concluído / falta fazer / arquivos principais).
- **Segredos:** nunca commitar chaves, tokens ou senhas; nunca exibir valores no chat. O `.env` daqui só tem `VITE_SITE_URL` (endereço público); não coloque segredos nele. Chaves de IA ficam no AWS Secrets Manager.
- Dados de pessoas (e-mails, telefones) não vão para o código nem para serviços externos.

## Padrão de interface, design & motion
Todo trabalho de tela segue a **Constituição de Design & Motion** do Assessor (`docs/CONSTITUICAO-DESIGN-MOTION.md` no repositório do Assessor):
header com glassmorphism, hero com stagger e blur-to-sharp, revelação ao rolar com `IntersectionObserver`, micro-interações com `cubic-bezier(0.16, 1, 0.3, 1)`, contraste WCAG AA, sem overflow em 390px, e fail-safe para `prefers-reduced-motion` / `?static=true`.
Neste app, mantenha também o padrão já existente: blocos via `<template data-bloco>` (ver "Engenharia de blocos" em `src/main.js`) e identidade OneVoice27 / azul ANP.
Nunca simular envio, integração ou confirmação real sem back-end conectado.

## Não se aplica aqui
- A regra de Tailscale (`100.82.176.70`) do Assessor não vale para este projeto: ele roda na AWS Amplify, não no servidor Tailscale.
