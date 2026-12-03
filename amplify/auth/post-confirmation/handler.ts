import type { PostConfirmationTriggerHandler } from 'aws-lambda';
import {
  CognitoIdentityProviderClient,
  AdminAddUserToGroupCommand,
  ListUsersInGroupCommand,
} from '@aws-sdk/client-cognito-identity-provider';

const client = new CognitoIdentityProviderClient();

/** Só o PRIMEIRO cadastro confirmado entra no grupo ADMIN. Os demais nunca veem o painel. */
export const handler: PostConfirmationTriggerHandler = async (event) => {
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') return event;
  const atual = await client.send(
    new ListUsersInGroupCommand({ UserPoolId: event.userPoolId, GroupName: 'ADMIN', Limit: 1 }),
  );
  if (!atual.Users || atual.Users.length === 0) {
    await client.send(
      new AdminAddUserToGroupCommand({ UserPoolId: event.userPoolId, Username: event.userName, GroupName: 'ADMIN' }),
    );
  }
  return event;
};
