import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { motorSvp } from '../functions/motor-svp/resource';

/**
 * Respostas dos departamentos.
 * Visitantes (líderes, sem login) só podem CRIAR. Só o grupo ADMIN (Pr. Eduardo) lê.
 */
const schema = a.schema({
  Resposta: a
    .model({
      departamentoId: a.string().required(),
      departamento: a.string(),
      liderNome: a.string(),
      texto: a.string(),
      dados: a.json(),
      anexos: a.json(),
      enviadoEm: a.datetime(),
      termoPastorEm: a.datetime(),
    })
    .authorization((allow) => [allow.guest().to(['create']), allow.group('ADMIN')]),

  /** Meu Planejamento do pastor (Planejador, Itinerário, Adm, Evangelístico). Só o grupo ADMIN lê e escreve. */
  Plano: a
    .model({
      chave: a.string().required(),
      dados: a.json(),
      atualizadoEm: a.datetime(),
    })
    .identifier(['chave'])
    .authorization((allow) => [allow.group('ADMIN')]),

  /** Layout do app (tema, blocos, mídia). Só o Ambiente do Desenvolvedor (DEV) edita; quem tem login só lê o publicado. */
  Layout: a
    .model({
      chave: a.string().required(),
      dados: a.json(),
      atualizadoEm: a.datetime(),
    })
    .identifier(['chave'])
    .authorization((allow) => [allow.group('DEV'), allow.authenticated().to(['read'])]),

  /** Motor SVP: chat de IA do Ambiente do Desenvolvedor. */
  motorSvp: a
    .query()
    .arguments({ mensagens: a.json(), layout: a.json(), blocos: a.json() })
    .returns(a.json())
    .authorization((allow) => [allow.group('DEV')])
    .handler(a.handler.function(motorSvp)),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'userPool' },
});
