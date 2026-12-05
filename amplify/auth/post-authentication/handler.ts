import type { PostAuthenticationTriggerHandler } from 'aws-lambda';
import {
  CognitoIdentityProviderClient,
  AdminAddUserToGroupCommand,
  AdminRemoveUserFromGroupCommand,
  ListUsersInGroupCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import { DONOS } from '../donos';

const client = new CognitoIdentityProviderClient();

/**
 * Reset automático do login do ambiente: se o e-mail que entrou é o dono fixo do ambiente (DONOS),
 * ele é colocado no grupo e as contas antigas que estavam no grupo saem. Nada muda para os outros e-mails.
 */
export const handler: PostAuthenticationTriggerHandler = async (event) => {
  const amb = event.request.clientMetadata?.amb;
  const grupo = amb === 'dev' ? 'DEV' : amb === 'rca' ? 'RCA' : 'ADMIN';
  const dono = (DONOS[grupo] || '').toLowerCase();
  const email = (event.request.userAttributes.email || '').toLowerCase();
  if (!dono || email !== dono) return event;

  const atual = await client.send(new ListUsersInGroupCommand({ UserPoolId: event.userPoolId, GroupName: grupo, Limit: 60 }));
  const membros = atual.Users || [];
  for (const u of membros) {
    if (u.Username && u.Username !== event.userName) {
      await client.send(new AdminRemoveUserFromGroupCommand({ UserPoolId: event.userPoolId, Username: u.Username, GroupName: grupo }));
    }
  }
  if (!membros.some((u) => u.Username === event.userName)) {
    await client.send(new AdminAddUserToGroupCommand({ UserPoolId: event.userPoolId, Username: event.userName, GroupName: grupo }));
  }
  return event;
};
