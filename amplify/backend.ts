import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { linkAnexo } from './functions/link-anexo/resource';
import { vincularPastor } from './functions/vincular-pastor/resource';

const backend = defineBackend({ auth, data, storage, linkAnexo, vincularPastor });

// Senha simples: mínimo 8 caracteres com pelo menos um número.
backend.auth.resources.cfnResources.cfnUserPool.policies = {
  passwordPolicy: {
    minimumLength: 8,
    requireLowercase: false,
    requireUppercase: false,
    requireNumbers: true,
    requireSymbols: false,
  },
};

const tPastor = backend.data.resources.tables['Pastor'];
const tResposta = backend.data.resources.tables['Resposta'];
const bucket = backend.storage.resources.bucket;

// link-anexo: lê o cadastro do pastor e gera links temporários dos anexos.
backend.linkAnexo.addEnvironment('PASTOR_TABLE', tPastor.tableName);
backend.linkAnexo.addEnvironment('BUCKET', bucket.bucketName);
tPastor.grantReadData(backend.linkAnexo.resources.lambda);
bucket.grantRead(backend.linkAnexo.resources.lambda, 'anexos/*');

// vincular-pastor: liga a conta ao pastor e às respostas dele.
backend.vincularPastor.addEnvironment('PASTOR_TABLE', tPastor.tableName);
backend.vincularPastor.addEnvironment('RESPOSTA_TABLE', tResposta.tableName);
tPastor.grantReadWriteData(backend.vincularPastor.resources.lambda);
tResposta.grantReadWriteData(backend.vincularPastor.resources.lambda);
