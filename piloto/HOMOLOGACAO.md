# Piloto de segurança · Etapa 1 (consulta aos departamentos)

Branch: `piloto-seguranca-etapa1`. Roda localmente ou no ambiente de teste da AWS descrito abaixo, sempre com **dados fictícios**.
Nada aqui altera o app atual, o painel pastoral ou o painel administrativo. Tudo fica dentro da pasta `piloto/` e de `amplify/functions/piloto/`, mais alguns ajustes no `backend.ts`, no `amplify.yml` e nos scripts do `package.json`.

## Ambiente de teste na AWS (autorizado pelo Pr. Eduardo em 03/12/2026)

- A branch `piloto-seguranca-etapa1` publica **apenas** o piloto: uma função Lambda com endereço próprio e uma tabela DynamoDB só dele. O app principal **não** é publicado nessa branch.
- O site inteiro pede senha antes de qualquer coisa (usuário: `piloto`). O repositório guarda só o hash da senha.
- Os dados são fictícios. A caixa de e-mail simulada (`/dev/caixa`) mostra os códigos, por isso o ambiente serve para demonstração, não para provar a proteção contra link encaminhado. Essa prova está nos testes automáticos.
- **Para remover tudo:** no console da Amplify, apague a branch `piloto-seguranca-etapa1`. Isso apaga a função, a tabela e os dados fictícios.
- **Limitação do ambiente de teste:** os registros ficam numa tabela só, e por isso a imutabilidade é garantida pela condição de gravação e pelo código, não pelo IAM. Em produção, versões, aceites e trilha vão para tabelas separadas, sem permissão de alterar nem apagar.

## Como abrir o ambiente de teste local

```bash
git checkout piloto-seguranca-etapa1
npm install
npm run piloto            # sobe em http://localhost:4317 (escuta só no próprio computador)
```

- Caixa de e-mail simulada, com os links dos convites e os códigos: http://localhost:4317/dev/caixa
- Painel do piloto (pastor e suporte fictícios): http://localhost:4317/painel
- Testes automáticos: `npm run piloto:testes`
- Conferir um comprovante baixado: `npm run piloto:verificar -- comprovante-XXXX.json`
- Tentar subir em modo produção: `node piloto/servidor.mjs --producao` (recusa e lista as pendências)

Contas fictícias (domínio `.test`, que não entrega e-mail real):

| Conta | Papel |
|---|---|
| lider.presidencia@exemplo.test | Líder · Presidência (fluxo de referência) |
| lider.tesouraria@exemplo.test | Líder · outro departamento |
| pastor.ficticio@exemplo.test | Pastor com a Presidência atribuída |
| pastor.outro@exemplo.test | Pastor sem a Presidência |
| suporte@exemplo.test | Suporte (opera, não lê conteúdo) |

## O que foi implementado

1. **Convite sem cadastro**
   - Cada convite é criado no servidor e vinculado a um departamento e a um e-mail que já precisa estar autorizado como líder daquele departamento.
   - O servidor guarda só o HMAC do token. O link, sozinho, não dá acesso a nada.
   - Ao abrir o link, o código de 6 dígitos vai **só** para o e-mail gravado no convite. A rota não aceita destinatário vindo da tela.
   - O código vale 10 minutos e é de uso único. Cada código aceita até 5 tentativas.
   - Envio de código: no mínimo 60 s entre um e outro, no máximo 3 por hora. Com 10 falhas na hora, o convite fica bloqueado por 1 h.
   - A sessão fica no servidor, com cookie HttpOnly e SameSite=Strict. Ela expira após 30 min sem uso ou 2 h no total, e a autorização é conferida de novo a cada pedido.
   - Ler o formulário, salvar e enviar exigem essa sessão.
   - O token sai da barra de endereço ao abrir, e a política `no-referrer` impede que ele vaze para outros sites.
   - Não coleta CPF nem biometria.
2. **Aceite verificável**
   - Antes do envio, a tela mostra a resposta completa e o termo com a sua versão.
   - O servidor só aceita o envio se o hash do que foi revisado for igual ao rascunho atual.
   - Cada envio vira uma **versão imutável**, com protocolo, data/hora, departamento, conta verificada, versão e hash do termo e hash do conteúdo.
   - O aceite do líder e o do pastor são registros separados, ligados à mesma versão e ao mesmo hash.
   - Uma correção gera a versão N+1 e pede novo aceite. A anterior continua intacta, com os aceites dela.
   - O pastor só aceita a versão vigente.
   - O comprovante leva o conteúdo idêntico ao aceito e é assinado com Ed25519. Dá para conferir fora do servidor com `verificar-comprovante.mjs`.
   - O texto do comprovante diz que **não** é assinatura digital certificada (ICP-Brasil).
   - Trilha de auditoria encadeada por hash: qualquer alteração ou remoção é detectada. A trilha não guarda conteúdo, código, token nem link.
3. **Controle institucional e LGPD**
   - O líder vê só as próprias versões. O pastor vê só os departamentos atribuídos a ele.
   - Suporte e qualquer outro papel não veem conteúdo, e as tentativas de acesso ficam registradas na trilha.
   - Não existe papel de empresa ou desenvolvedor com acesso às respostas.
   - Áudio, anexos, exportação automática e integrações de IA estão desligados, e o servidor recusa esses campos.
   - O aviso de privacidade tem os campos prontos em `config/privacidade.json`, todos vazios para a ANP preencher.

## Verificações que passaram (18/18)

- Convite recebido e validado pelo destinatário (com código de uso único e expiração).
- Link encaminhado não libera acesso: o código vai para o dono, as tentativas são limitadas e o bloqueio acontece.
- Outro departamento, outro pastor e o perfil de suporte recebem 403, e isso fica na trilha.
- O comprovante é igual, byte a byte, ao conteúdo aceito. A assinatura é válida, e qualquer alteração a invalida.
- A correção gera a versão 2, e a versão 1 continua idêntica, com os aceites dela.
- O armazenamento recusa sobrescrever ou apagar versões, aceites e trilha.
- Sessão expirada, conta desativada, campos proibidos, CSRF e cabeçalhos de segurança foram testados.
- O modo produção recusa subir enquanto houver pendência.

## Bloqueios de produção (registrados no código e exibidos ao suporte)

1. A entidade indicada pela ANP para controlar dados e nuvem não está definida.
2. Hoje o app roda na conta AWS pessoal do pastor. Falta conta, chaves KMS, backups e permissões IAM sob controle da entidade.
3. Falta remover e comprovar o acesso de empresa e desenvolvedor.
4. Faltam os dados do aviso de privacidade, a confirmar pela ANP: controlador, finalidade, base legal, retenção, compartilhamento, contato do encarregado e direitos do titular.
5. O termo ainda é minuta e precisa do texto aprovado pela ANP.

## O que falta para homologação

- **Integridade fora do banco.** Hoje a trilha e os comprovantes dependem do próprio servidor. Faltam:
  - carimbo de tempo externo (RFC 3161) ou ancoragem periódica do último hash da trilha em local de terceiro;
  - chave de assinatura em KMS da entidade, no lugar da chave local, com a impressão publicada em canal oficial.
- **E-mail real.** Hoje é uma caixa simulada. Falta SES com domínio institucional verificado (SPF, DKIM e DMARC) na conta da entidade.
- **Persistência em produção:**
  - funções Lambda com as regras de `nucleo/servico.mjs`;
  - tabelas DynamoDB sem nenhum acesso direto pelo navegador;
  - IAM sem `UpdateItem` e `DeleteItem` nas tabelas de versões, aceites e trilha;
  - backups (PITR) da entidade.
- **Rota pública atual.** O modelo `Resposta` permite que visitantes criem respostas. Para a Etapa 1, essa rota precisa ser desativada antes da produção, para não haver um caminho paralelo sem verificação.
- **Cadastro dos e-mails institucionais reais.** Só deve acontecer depois da aprovação, sem usar o e-mail do Pr. Walter no piloto.
- **Revisão independente.** Teste por pessoa que não construiu o piloto e revisão jurídica do termo e do aviso.
- **Risco conhecido.** Quem tiver o link encaminhado pode esgotar as tentativas e bloquear o convite por 1 h. É o custo de impedir tentativas de adivinhar o código. A solução é o pastor gerar um convite novo.
