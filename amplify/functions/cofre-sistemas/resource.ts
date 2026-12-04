import { defineFunction } from '@aws-amplify/backend';

/** Cofre dos sistemas oficiais (ACMS, 7Mount, Minha ES): guarda a senha do pastor criptografada no AWS Secrets Manager.
 *  O app nunca lê a senha de volta; só o agente explorador usa, na rodada. */
export const cofreSistemas = defineFunction({ name: 'cofre-sistemas', entry: './handler.ts', runtime: 22, timeoutSeconds: 15 });
