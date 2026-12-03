import type { Schema } from '../../data/resource';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const s3 = new S3Client({});

export const handler: Schema['linkAnexo']['functionHandler'] = async (event) => {
  const id = event.identity as { sub?: string; groups?: string[] | null } | null;
  const path = String(event.arguments.path || '');
  if (!id?.sub || !path.startsWith('anexos/') || path.includes('..')) throw new Error('Acesso negado');
  const admin = (id.groups || []).includes('ADMIN');
  if (!admin) {
    const slug = path.split('/')[1];
    const r = await ddb.send(new GetCommand({ TableName: process.env.PASTOR_TABLE, Key: { slug } }));
    if (!r.Item || r.Item.donoSub !== id.sub) throw new Error('Acesso negado');
  }
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: process.env.BUCKET, Key: path }), { expiresIn: 3600 });
};
