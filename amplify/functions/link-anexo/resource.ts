import { defineFunction } from '@aws-amplify/backend';

/** Gera link temporário (1 h) para um anexo — só para o ADMIN ou o pastor dono. */
export const linkAnexo = defineFunction({
  name: 'link-anexo',
  resourceGroupName: 'data',
  timeoutSeconds: 10,
});
