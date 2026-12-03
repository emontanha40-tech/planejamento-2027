import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { piloto } from './functions/piloto/resource';
import { Stack, RemovalPolicy, CfnOutput } from 'aws-cdk-lib';
import { Table, AttributeType, BillingMode } from 'aws-cdk-lib/aws-dynamodb';
import { FunctionUrlAuthType } from 'aws-cdk-lib/aws-lambda';

const backend = defineBackend({ auth, data, storage, piloto });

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

// ---- Piloto de segurança · Etapa 1 (somente na branch piloto-seguranca-etapa1, dados fictícios) ----
const fnPiloto = backend.piloto.resources.lambda;
const pilhaPiloto = Stack.of(fnPiloto);
const tabelaPiloto = new Table(pilhaPiloto, 'PilotoEtapa1', {
  partitionKey: { name: 'col', type: AttributeType.STRING },
  sortKey: { name: 'k', type: AttributeType.STRING },
  billingMode: BillingMode.PAY_PER_REQUEST,
  removalPolicy: RemovalPolicy.DESTROY, // ambiente de teste: apagar a branch apaga os dados fictícios
});
tabelaPiloto.grant(fnPiloto, 'dynamodb:Scan', 'dynamodb:PutItem', 'dynamodb:DeleteItem', 'dynamodb:ConditionCheckItem');
backend.piloto.addEnvironment('PILOTO_TABELA', tabelaPiloto.tableName);
const urlPiloto = fnPiloto.addFunctionUrl({ authType: FunctionUrlAuthType.NONE }); // a senha é exigida pelo próprio piloto
new CfnOutput(pilhaPiloto, 'PilotoUrl', { value: urlPiloto.url });
backend.addOutput({ custom: { pilotoUrl: urlPiloto.url } });
