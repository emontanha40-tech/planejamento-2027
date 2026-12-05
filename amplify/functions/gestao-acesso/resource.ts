import { defineFunction } from '@aws-amplify/backend';

/** Gestão de acessos do RCA: confere quem já criou conta e faz o reset de senha (senha provisória).
 *  Só o grupo RCA chama. Fica junto do banco (resourceGroupName 'data') para, na próxima fatia, apagar os dados particulares no desligamento. */
export const gestaoAcesso = defineFunction({
  name: 'gestao-acesso',
  entry: './handler.ts',
  runtime: 22,
  timeoutSeconds: 20,
  resourceGroupName: 'data',
});
