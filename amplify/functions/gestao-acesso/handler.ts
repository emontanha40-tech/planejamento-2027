import type { AppSyncResolverHandler } from 'aws-lambda';
import { randomInt } from 'node:crypto';
import {
  CognitoIdentityProviderClient,
  AdminGetUserCommand,
  AdminSetUserPasswordCommand,
  AdminConfirmSignUpCommand,
  AdminUpdateUserAttributesCommand,
  UserNotFoundException,
} from '@aws-sdk/client-cognito-identity-provider';

const cognito = new CognitoIdentityProviderClient();
const POOL = process.env.USER_POOL_ID;

type Args = { acao: string; email?: string | null; emails?: string | null };

/** Senha provisória legível (vai pelo WhatsApp): 8+ caracteres com número, sem letras confusas. */
const provisoria = () => {
  const L = 'abcdefghjkmnpqrstuvwxyz', P = (n: number) => Array.from({ length: n }, () => L[randomInt(L.length)]).join('');
  return `${P(1).toUpperCase()}${P(3)}-${randomInt(1000, 9999)}`;
};

async function conta(email: string) {
  try {
    const u = await cognito.send(new AdminGetUserCommand({ UserPoolId: POOL, Username: email }));
    return { existe: true, status: u.UserStatus || '', ativa: u.Enabled !== false };
  } catch (e) {
    if (e instanceof UserNotFoundException || (e as Error).name === 'UserNotFoundException') return { existe: false, status: '', ativa: false };
    throw e;
  }
}

/**
 * acao 'status': emails = JSON com a lista de e-mails → { [email]: { existe, status } } (só se a conta existe; nada dos dados da pessoa).
 * acao 'reset': email → define uma senha provisória; no próximo login a pessoa é obrigada a criar a dela.
 *   A conta (e tudo que ela tem: anotações, planos, aceites) continua a mesma: só a senha muda.
 */
export const handler: AppSyncResolverHandler<Args, string> = async (event) => {
  const { acao } = event.arguments;
  if (acao === 'status') {
    let L: string[] = [];
    try { L = JSON.parse(event.arguments.emails || '[]'); } catch { L = []; }
    const out: Record<string, { existe: boolean; status: string }> = {};
    for (const em of L.slice(0, 200)) { const e = String(em).toLowerCase(); const c = await conta(e); out[e] = { existe: c.existe, status: c.status }; }
    return JSON.stringify(out);
  }
  if (acao === 'reset') {
    const email = String(event.arguments.email || '').toLowerCase();
    if (!email) return JSON.stringify({ ok: false, motivo: 'semEmail' });
    const c = await conta(email);
    if (!c.existe) return JSON.stringify({ ok: false, motivo: 'semConta' });
    if (c.status === 'UNCONFIRMED') await cognito.send(new AdminConfirmSignUpCommand({ UserPoolId: POOL, Username: email }));
    // o e-mail já foi conferido pelo RCA: marca como verificado para a recuperação por e-mail também funcionar
    await cognito.send(new AdminUpdateUserAttributesCommand({ UserPoolId: POOL, Username: email, UserAttributes: [{ Name: 'email_verified', Value: 'true' }] }));
    const senha = provisoria();
    await cognito.send(new AdminSetUserPasswordCommand({ UserPoolId: POOL, Username: email, Password: senha, Permanent: false }));
    return JSON.stringify({ ok: true, senha });
  }
  return JSON.stringify({ ok: false, motivo: 'acaoDesconhecida' });
};
