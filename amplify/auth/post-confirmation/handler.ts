import type { PostConfirmationTriggerHandler } from 'aws-lambda';
import {
  CognitoIdentityProviderClient,
  AdminAddUserToGroupCommand,
  ListUsersInGroupCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import { DONOS } from '../donos';

const client = new CognitoIdentityProviderClient();

/**
 * Só o PRIMEIRO cadastro confirmado de cada ambiente entra no grupo dele:
 * pelo link do painel → ADMIN; pelo link do Ambiente do Desenvolvedor (#dev) → DEV; pelo link do RCA (#rca) → RCA. Os demais não entram em nada.
 */
export const handler: PostConfirmationTriggerHandler = async (event) => {
  if (event.triggerSource !== 'PostConfirmation_ConfirmSignUp') return event;
  const amb = event.request.clientMetadata?.amb;
  if (amb === 'equipe') return event; // Equipe não entra em grupo: quem libera é a autorização do RCA (função meu-acesso).
  const grupo = amb === 'dev' ? 'DEV' : amb === 'rca' ? 'RCA' : 'ADMIN';
  const atual = await client.send(
    new ListUsersInGroupCommand({ UserPoolId: event.userPoolId, GroupName: grupo, Limit: 1 }),
  );
  const dono = (DONOS[grupo] || '').toLowerCase();
  const email = (event.request.userAttributes.email || '').toLowerCase();
  // Com dono fixo, só o dono entra (o resto é feito no login). Sem dono fixo, vale o 1º cadastro.
  if (dono ? email === dono : !atual.Users || atual.Users.length === 0) {
    await client.send(
      new AdminAddUserToGroupCommand({ UserPoolId: event.userPoolId, Username: event.userName, GroupName: grupo }),
    );
  }
  return event;
};
