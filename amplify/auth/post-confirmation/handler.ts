import type { PostConfirmationTriggerHandler } from 'aws-lambda';
import {
  CognitoIdentityProviderClient,
  AdminAddUserToGroupCommand,
  ListUsersInGroupCommand,
} from '@aws-sdk/client-cognito-identity-provider';

const client = new CognitoIdentityProviderClient();

/**
 * Só o PRIMEIRO cadastro confirmado de cada ambiente entra no grupo dele:
 * pelo link do painel → ADMIN; pelo link do Ambiente do Desenvolvedor (#dev) → DEV. Os demais não entram em nada.
 */
export const handler: PostConfirmationTriggerHandler = async (event) => {
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') return event;
  const grupo = event.request.clientMetadata?.amb === 'dev' ? 'DEV' : 'ADMIN';
  const atual = await client.send(
    new ListUsersInGroupCommand({ UserPoolId: event.userPoolId, GroupName: grupo, Limit: 1 }),
  );
  if (!atual.Users || atual.Users.length === 0) {
    await client.send(
      new AdminAddUserToGroupCommand({ UserPoolId: event.userPoolId, Username: event.userName, GroupName: grupo }),
    );
  }
  return event;
};
