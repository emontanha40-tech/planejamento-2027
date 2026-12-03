import { defineAuth } from '@aws-amplify/backend';
import { postConfirmation } from './post-confirmation/resource';

/** Login do painel (somente o Pr. Eduardo). O primeiro usuário confirmado vira ADMIN. */
export const auth = defineAuth({
  loginWith: { email: true },
  groups: ['ADMIN'],
  triggers: { postConfirmation },
  access: (allow) => [
    allow.resource(postConfirmation).to(['addUserToGroup', 'listUsersInGroup']),
  ],
});
