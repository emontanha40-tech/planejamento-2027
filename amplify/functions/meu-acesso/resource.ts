import { defineFunction } from '@aws-amplify/backend';

/** Meu acesso: diz a quem entrou pelo link da Equipe (#equipe) se o e-mail dele está autorizado pelo RCA.
 *  Fica junto do banco (resourceGroupName 'data') para ler a tabela de autorizações sem dependência circular. */
export const meuAcesso = defineFunction({
  name: 'meu-acesso',
  entry: './handler.ts',
  runtime: 22,
  timeoutSeconds: 10,
  resourceGroupName: 'data',
});
