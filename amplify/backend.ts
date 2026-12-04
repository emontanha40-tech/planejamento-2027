import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { cofreSistemas } from './functions/cofre-sistemas/resource';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { Stack } from 'aws-cdk-lib';

const backend = defineBackend({ auth, data, storage, cofreSistemas });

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

// Login fica salvo: uma vez conectado, o aparelho continua conectado por até 10 anos (renova sozinho).
// Só sai quando a pessoa toca em "Sair" ou quando o acesso é revogado.
const { cfnUserPoolClient } = backend.auth.resources.cfnResources;
cfnUserPoolClient.refreshTokenValidity = 3650;
cfnUserPoolClient.accessTokenValidity = 60;
cfnUserPoolClient.idTokenValidity = 60;
cfnUserPoolClient.tokenValidityUnits = { refreshToken: 'days', accessToken: 'minutes', idToken: 'minutes' };

// Cofre: a função só mexe nos segredos com o prefixo do app (um por pastor).
const cofreFn = backend.cofreSistemas.resources.lambda;
cofreFn.addToRolePolicy(new PolicyStatement({
  actions: ['secretsmanager:CreateSecret', 'secretsmanager:PutSecretValue', 'secretsmanager:DeleteSecret', 'secretsmanager:DescribeSecret'],
  resources: [`arn:aws:secretsmanager:${Stack.of(cofreFn).region}:${Stack.of(cofreFn).account}:secret:planejamento-2027/sistemas/*`],
}));
