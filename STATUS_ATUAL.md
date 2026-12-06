# STATUS ATUAL — Planejamento 2027

_Atualizado em 05/12/2026._

## Concluído
- **05/12** Removido o cartão "Studio Visual Pro" do painel (`src/main.js`, `index.html`).
- **05/12** Botão SVP da barra do Estúdio aparece só no Ambiente do Desenvolvedor (`#dev`) (`src/main.js`).
- **05/12** RCA: bloco **Gerar login** (lista os acessos ativos, envia o link `/#equipe` pelo WhatsApp ou copia a mensagem; registra na Auditoria).
- **05/12** **Área da Equipe** (`/#equipe`): a pessoa autorizada cria a própria conta; a função `meu-acesso` confere a autorização do RCA a cada entrada (revogado/vencido/não autorizado não entra). Mostra dados do acesso, Termo LGPD e Sistemas oficiais.
- **05/12** Design · fatia 1 (contraste WCAG AA): cinza de apoio `--mute` #6b7d99 → #5c6e8c (4,18 → 5,17:1) e datas `.fix`/dica do Alvo saem do azul-claro (2,55:1). Auditoria em 390px: formulário, painel, RCA e Equipe sem falhas de contraste, sem overflow, sem erros no console; conteúdo visível com `prefers-reduced-motion` e `?static=true`.
- **05/12** Meu Itinerário enxuto e premium: sai o bloco Férias pastorais (e o bloqueio de datas por férias); períodos só 1º–4º trimestre (seletor com indicador deslizante); distrito fixo do painel (sem lista); Sábado/Quarta/Domingo em cartões com check e nº de cultos; meses e "Igrejas e horários" no padrão dos blocos do painel; horário personalizável por data (selo verde volta ao padrão; trocar a igreja volta ao horário dela). Planos salvos com semestre/ano abrem no 1º tri. Validado no navegador (390px, sem erros).
- **05/12** Correção do palco: com login salvo, a cortina roxa cobria a tela por ~1,5 s entre a abertura OneVoice27 e o painel (#painel, #dev e #rca). Agora a abertura esmaece e revela o painel direto, e o fundo/barra de status clareiam junto (`src/main.js`: `Palco.ir` e controle de cor). Sem login, abertura → login segue igual. Validado filmando a abertura com sessão simulada.
- **05/12** RCA para teste real com pastores (fatia 1): **Cadastro** (e-mail + nome + função + distrito/área + WhatsApp + blocos liberados, já marcados conforme a função) e **Pessoas** (tocar na pessoa abre: escolher blocos, validade, salvar permissões, enviar link pelo WhatsApp, copiar mensagem, **reset de senha**, revogar/reativar; mostra se a conta já foi criada). O reset gera uma senha provisória (função `gestao-acesso`); no próximo login o app pede a senha nova e nada da pessoa se perde. Quem o RCA autorizou entra em `#painel`/`#equipe` no **modo pastor**: nome e função no topo, só os blocos liberados (Meu Alvo, Meu Planejamento e Acordo nunca aparecem). Conta que já existe (ex.: a do #dev) agora é levada para "Entrar" em vez de travar no "Criar conta". Validado no navegador (390px, sem erros) e na síntese do back-end.
- **06/12** Novo bloco **Atendimentos da Associação**: cruza o itinerário de toda a Administração e dos departamentais com as igrejas do distrito de quem está no painel (por sábado; foto, função, igreja, evento e WhatsApp; "Já realizados" recolhido). Automático por distrito: cada pastor autorizado vê o próprio. Liberável pelo RCA. Correção: distrito do RCA que não bate com a lista não cai mais em Ivaiporã; o Cadastro sugere os 44 distritos.
- **06/12** Igrejas ANP mostra só os Distritos: a lista de Departamentais saiu (eles ficam nos blocos Administração e Departamentos).
- **06/12** Administração e Departamentos: ícone do WhatsApp em todas as pessoas. Vazio (claro) até cadastrar: tocar no ícone pede o número; com número, abre a conversa. "Trocar WhatsApp" fica dentro da pessoa aberta. Os números ficam também na AWS (agenda `Contato`): trocar de celular não perde nada, e os que já estavam só no celular sobem sozinhos ao abrir o painel.
- **06/12** **Cruzamento de WhatsApp dos pastores** entre Igrejas ANP (pastor One) e RCA: nova agenda `Contato` (só nome, função, WhatsApp e e-mail; ADMIN e RCA). Editar o WhatsApp de um lado aparece no outro; no Cadastro do RCA, ao escolher "Pastor distrital" e o distrito (ou o nome de um departamental), o WhatsApp e o nome vêm sozinhos. Os contatos já salvos em Igrejas ANP vão para a agenda ao abrir o bloco. O RCA continua sem ver nenhum dado de planejamento.
- **06/12** Botão **Escolher dos contatos** só nos campos de WhatsApp dos pastores (pastor One: Editar contato em Igrejas ANP; RCA: Cadastro e Pessoas). Abre a agenda do celular e preenche nome e telefone do contato escolhido (o app recebe só esse contato). Só aparece no Android/Chrome; no iPhone o navegador não permite e nada muda. Validado no navegador (390px, sem erros).
- **05/12** Regras do Assessor de Programação trazidas para o projeto (`CLAUDE.md`), mais `MAPA.md` e este arquivo.

## Falta fazer / pendências
- Confirmar no celular o deploy (back-end novo: `gestao-acesso`) e testar com a conta da Tainá (Secretaria).
- Fatia 2: dados particulares por pessoa (Meu Alvo, Meu Planejamento e Itinerário de cada pastor) e ação **Desligar** no RCA (apaga dados pessoais e a conta, mantém os da função/departamento).
- Revogação só barra quem já está com o app aberto na próxima abertura (não derruba a sessão na hora).
- Constituição de Design · próximas fatias: 2) foco visível por teclado e curva padrão `cubic-bezier(0.16, 1, 0.3, 1)` nos toques; 3) `text-wrap: balance/pretty` nos títulos e textos; 4) revelação suave ao rolar (`IntersectionObserver`) nos blocos, com fail-safe.
- Ramos antigos no GitHub (`assessor-de-planejamento`, `motor-svp`, `motor-svp-v2`, `multi-pastor`, `piloto-seguranca-etapa1`): decidir se ainda servem.

## Arquivos principais
`index.html`, `src/main.js`, `amplify/data/resource.ts`, `amplify/backend.ts`, `amplify/functions/meu-acesso/`, `amplify/functions/gestao-acesso/`.
