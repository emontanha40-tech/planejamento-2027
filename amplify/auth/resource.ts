import { defineAuth } from '@aws-amplify/backend';
import { postConfirmation } from './post-confirmation/resource';
import { postAuthentication } from './post-authentication/resource';

/** Logins: painel (ADMIN), Ambiente do Desenvolvedor (DEV) e RCA – Regularização e Controle de Acessos (RCA). Cada um é uma conta separada. */
export const auth = defineAuth({
  loginWith: { email: true },
  groups: ['ADMIN', 'DEV', 'RCA'],
  triggers: { postConfirmation, postAuthentication },
  access: (allow) => [
    allow.resource(postConfirmation).to(['addUserToGroup', 'listUsersInGroup']),
    allow.resource(postAuthentication).to(['addUserToGroup', 'removeUserFromGroup', 'listUsersInGroup']),
  ],
});
