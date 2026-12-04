import { SecretsManagerClient, CreateSecretCommand, PutSecretValueCommand, DeleteSecretCommand, DescribeSecretCommand } from '@aws-sdk/client-secrets-manager';

const sm = new SecretsManagerClient();
type Ev = { arguments: { acao: string; email?: string; senha?: string; hora?: string }; identity: { sub: string; username?: string } };

/** acao: "status" | "salvar" | "apagar". A senha nunca é devolvida ao app. */
export const handler = async (event: Ev) => {
  const nome = `planejamento-2027/sistemas/${event.identity.sub}`;
  const { acao, email, senha, hora } = event.arguments;
  const existe = async () => { try { const d = await sm.send(new DescribeSecretCommand({ SecretId: nome })); return d.DeletedDate ? null : d; } catch { return null; } };
  if (acao === 'status') { const d = await existe(); return JSON.stringify({ conectado: !!d, desde: d?.LastChangedDate || d?.CreatedDate || null }); }
  if (acao === 'apagar') { if (await existe()) await sm.send(new DeleteSecretCommand({ SecretId: nome, ForceDeleteWithoutRecovery: true })); return JSON.stringify({ conectado: false }); }
  if (acao === 'salvar') {
    if (!email || !/@adventistas\.org$/i.test(email) || !senha || senha.length < 4) throw new Error('Informe o e-mail @adventistas.org e a senha.');
    const valor = JSON.stringify({ email: email.toLowerCase(), senha, hora: hora || '05:00', dono: event.identity.sub, salvoEm: new Date().toISOString() });
    if (await existe()) await sm.send(new PutSecretValueCommand({ SecretId: nome, SecretString: valor }));
    else await sm.send(new CreateSecretCommand({ Name: nome, SecretString: valor, Description: 'Acesso do pastor aos sistemas oficiais (piloto). Só o agente explorador lê.' }));
    return JSON.stringify({ conectado: true, desde: new Date().toISOString() });
  }
  throw new Error('Ação inválida');
};
