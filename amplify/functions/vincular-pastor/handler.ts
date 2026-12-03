import type { Schema } from '../../data/resource';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

async function scanTudo(TableName: string, FilterExpression: string, values: Record<string, unknown>) {
  const itens: Record<string, any>[] = [];
  let ExclusiveStartKey: Record<string, any> | undefined;
  do {
    const r = await ddb.send(new ScanCommand({ TableName, FilterExpression, ExpressionAttributeValues: values, ExclusiveStartKey }));
    itens.push(...(r.Items || []));
    ExclusiveStartKey = r.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return itens;
}

export const handler: Schema['vincularPastor']['functionHandler'] = async (event) => {
  const id = event.identity as { sub?: string; claims?: Record<string, any> } | null;
  const sub = id?.sub, email = String(id?.claims?.email || '').toLowerCase();
  if (!sub || !email) return JSON.stringify([]);
  const P = process.env.PASTOR_TABLE!, R = process.env.RESPOSTA_TABLE!;
  const pastores = await scanTudo(P, 'donoEmail = :e', { ':e': email });
  const slugs: string[] = [];
  for (const p of pastores) {
    if (p.donoSub && p.donoSub !== sub) continue; // já pertence a outra conta
    if (p.donoSub !== sub) {
      await ddb.send(new UpdateCommand({ TableName: P, Key: { slug: p.slug }, UpdateExpression: 'SET donoSub = :s', ExpressionAttributeValues: { ':s': sub } }));
    }
    slugs.push(p.slug);
    // Respostas enviadas antes do pastor criar a conta passam a ser dele.
    const orfas = await scanTudo(R, 'pastorSlug = :p AND (attribute_not_exists(dono) OR dono = :n)', { ':p': p.slug, ':n': null });
    for (const r of orfas) {
      await ddb.send(new UpdateCommand({ TableName: R, Key: { id: r.id }, UpdateExpression: 'SET dono = :s', ExpressionAttributeValues: { ':s': sub } }));
    }
  }
  return JSON.stringify(slugs);
};
