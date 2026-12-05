import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { cofreSistemas } from './functions/cofre-sistemas/resource';
import { motorSvp } from './functions/motor-svp/resource';
import { meuAcesso } from './functions/meu-acesso/resource';
import { gestaoAcesso } from './functions/gestao-acesso/resource';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { Stack } from 'aws-cdk-lib';

const backend = defineBackend({ auth, data, storage, cofreSistemas, motorSvp, meuAcesso, gestaoAcesso });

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

// Motor SVP: lê e grava só o próprio cofre de chaves.
const svpFn = backend.motorSvp.resources.lambda;
svpFn.addToRolePolicy(new PolicyStatement({
  actions: ['secretsmanager:GetSecretValue', 'secretsmanager:CreateSecret', 'secretsmanager:PutSecretValue', 'secretsmanager:DescribeSecret'],
  resources: [`arn:aws:secretsmanager:${Stack.of(svpFn).region}:${Stack.of(svpFn).account}:secret:planejamento-2027/motor-svp*`],
}));

// Meu acesso (Área da Equipe): só LÊ a tabela de autorizações do RCA e o e-mail da própria conta no Cognito.
const acessoFn = backend.meuAcesso.resources.lambda;
const tabelaAut = backend.data.resources.tables['Autorizacao'];
tabelaAut.grantReadData(acessoFn);
backend.meuAcesso.addEnvironment('AUTORIZACAO_TABLE', tabelaAut.tableName);
backend.meuAcesso.addEnvironment('USER_POOL_ID', backend.auth.resources.userPool.userPoolId);
acessoFn.addToRolePolicy(new PolicyStatement({
  actions: ['cognito-idp:AdminGetUser'],
  resources: [backend.auth.resources.userPool.userPoolArn],
}));

// Gestão de acessos (RCA): só mexe na conta de login (existe? senha provisória). Não lê dados das pessoas.
backend.gestaoAcesso.addEnvironment('USER_POOL_ID', backend.auth.resources.userPool.userPoolId);
backend.gestaoAcesso.resources.lambda.addToRolePolicy(new PolicyStatement({
  actions: ['cognito-idp:AdminGetUser', 'cognito-idp:AdminSetUserPassword', 'cognito-idp:AdminConfirmSignUp', 'cognito-idp:AdminUpdateUserAttributes'],
  resources: [backend.auth.resources.userPool.userPoolArn],
}));
