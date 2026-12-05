import type { AppSyncResolverHandler } from 'aws-lambda';
import { DynamoDBClient, GetItemCommand } from '@aws-sdk/client-dynamodb';
import { CognitoIdentityProviderClient, AdminGetUserCommand } from '@aws-sdk/client-cognito-identity-provider';

const ddb = new DynamoDBClient();
const cognito = new CognitoIdentityProviderClient();

type Resultado = { status: "ativo" | "revogado" | "vencido" | "nao"; email?: string; nome?: string; funcao?: string; area?: string; validade?: string; blocos?: string[] };

/** Data de hoje no horário de Brasília (AAAA-MM-DD), para comparar com a validade. */
const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

/**
 * Lê só a autorização de QUEM chamou (pelo e-mail da própria conta). Nunca devolve a de outra pessoa.
 * ativo = autorizado e dentro da validade | revogado | vencido | nao = e-mail não autorizado pelo RCA.
 */
export const handler: AppSyncResolverHandler<Record<string, never>, string> = async (event) => {
  const id = event.identity as { username?: string; claims?: Record<string, unknown> } | null;
  let email = String(id?.claims?.email || '').toLowerCase();
  if (!email && id?.username) {
    const u = await cognito.send(new AdminGetUserCommand({ UserPoolId: process.env.USER_POOL_ID, Username: id.username }));
    email = String(u.UserAttributes?.find((a) => a.Name === 'email')?.Value || '').toLowerCase();
  }
  if (!email) return JSON.stringify({ status: 'nao' } satisfies Resultado);

  const r = await ddb.send(new GetItemCommand({ TableName: process.env.AUTORIZACAO_TABLE, Key: { email: { S: email } } }));
  const it = r.Item;
  if (!it) return JSON.stringify({ status: 'nao', email } satisfies Resultado);
  const s = (k: string) => it[k]?.S || '';
  const validade = s('validade');
  const blocos = (it.blocos?.L || []).map((x) => x.S || "").filter(Boolean);
  const status: Resultado["status"] = s('status') === 'revogado' ? 'revogado' : validade && validade < hoje() ? 'vencido' : 'ativo';
  return JSON.stringify({ status, email, nome: s("nome"), funcao: s("funcao"), area: s("area"), validade, blocos } satisfies Resultado);
};
