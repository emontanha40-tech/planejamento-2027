import { defineFunction } from '@aws-amplify/backend';

/** Liga a conta que acabou de entrar ao(s) pastor(es) cadastrado(s) com o mesmo e-mail. */
export const vincularPastor = defineFunction({
  name: 'vincular-pastor',
  resourceGroupName: 'data',
  timeoutSeconds: 20,
});
