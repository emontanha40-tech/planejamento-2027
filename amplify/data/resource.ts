import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { linkAnexo } from '../functions/link-anexo/resource';
import { vincularPastor } from '../functions/vincular-pastor/resource';

/**
 * Apsel Tech · Planejamento — vários pastores no mesmo sistema.
 * - Pastor: dados públicos do link de cada pastor (nome, distrito, departamentos…).
 * - Resposta: líderes (sem login) só CRIAM; lê quem é ADMIN ou o pastor dono.
 */
const schema = a.schema({
  Pastor: a
    .model({
      slug: a.string().required(),
      nome: a.string().required(),
      curto: a.string(),
      distrito: a.string(),
      associacao: a.string(),
      sigla: a.string(),
      instagram: a.string(),
      foto: a.string(),
      departamentos: a.json(),
      ativo: a.boolean(),
      donoSub: a.string(),
      donoEmail: a.string().authorization((allow) => [allow.group('ADMIN')]),
    })
    .identifier(['slug'])
    .authorization((allow) => [
      allow.guest().to(['read']),
      allow.authenticated().to(['read']),
      allow.group('ADMIN'),
    ]),

  Resposta: a
    .model({
      pastorSlug: a.string(),
      dono: a.string(),
      departamentoId: a.string().required(),
      departamento: a.string(),
      liderNome: a.string(),
      texto: a.string(),
      dados: a.json(),
      anexos: a.json(),
      enviadoEm: a.datetime(),
      termoPastorEm: a.datetime(),
    })
    .authorization((allow) => [
      allow.guest().to(['create']),
      allow.group('ADMIN'),
      allow.ownerDefinedIn('dono').identityClaim('sub').to(['read', 'delete']),
    ]),

  linkAnexo: a
    .query()
    .arguments({ path: a.string().required() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(linkAnexo)),

  vincularPastor: a
    .mutation()
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(vincularPastor)),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'userPool' },
});
