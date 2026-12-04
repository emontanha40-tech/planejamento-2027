import { defineAuth } from '@aws-amplify/backend';
import { postConfirmation } from './post-confirmation/resource';

/** Login do painel (ADMIN: Pr. Eduardo) e do Ambiente do Desenvolvedor (DEV, conta separada). */
export const auth = defineAuth({
  loginWith: { email: true },
  groups: ['ADMIN', 'DEV'],
  triggers: { postConfirmation },
  access: (allow) => [
    allow.resource(postConfirmation).to(['addUserToGroup', 'listUsersInGroup']),
  ],
});
