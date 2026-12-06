import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { cofreSistemas } from '../functions/cofre-sistemas/resource';
import { motorSvp } from '../functions/motor-svp/resource';
import { meuAcesso } from '../functions/meu-acesso/resource';
import { gestaoAcesso } from '../functions/gestao-acesso/resource';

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
  /**
   * RCA – Regularização e Controle de Acessos.
   * O RCA cadastra quem pode usar o app (e-mail, função, área, validade). Só o RCA lê e altera.
   * O RCA nunca lê dados dos pastores (Plano, Visita): esses modelos não dão acesso ao grupo RCA.
   */
  Autorizacao: a
    .model({
      email: a.string().required(),
      nome: a.string(),
      funcao: a.string(),
      area: a.string(),
      validade: a.date(),
      status: a.string(),
      whatsapp: a.string(),
      blocos: a.string().array(),
      autorizadoPor: a.string(),
      atualizadoEm: a.datetime(),
    })
    .identifier(['email'])
    .authorization((allow) => [allow.group('RCA')]),

  /**
   * Agenda de contatos dos pastores (nome, função, WhatsApp e e-mail), cruzada entre o pastor One (Igrejas ANP) e o RCA.
   * Só contato: nenhum dado de planejamento passa por aqui. chave = "dist:<Distrito>" ou "dep:<Nome>".
   */
  Contato: a
    .model({ chave: a.string().required(), nome: a.string(), funcao: a.string(), whatsapp: a.string(), email: a.string(), atualizadoEm: a.datetime() })
    .identifier(['chave'])
    .authorization((allow) => [allow.groups(['ADMIN', 'RCA'])]),

  /** Registro de auditoria do RCA: só se cria e lê, nunca se altera. */
  Auditoria: a
    .model({ acao: a.string().required(), alvo: a.string(), detalhe: a.string(), feitoPor: a.string(), em: a.datetime() })
    .authorization((allow) => [allow.group('RCA').to(['create', 'read'])]),

  /** Aceite do termo LGPD (versionado), confirmado por código no e-mail. O RCA vê QUEM aceitou, nada além disso. */
  Aceite: a
    .model({ versao: a.string().required(), email: a.string(), aceitoEm: a.datetime(), dispositivo: a.string() })
    .authorization((allow) => [allow.owner().to(['create', 'read']), allow.group('RCA').to(['read'])]),

  /** Minhas visitas: dados pessoais de pastoral. Só o dono lê e escreve. Nem DEV, nem RCA, nem a empresa. */
  Visita: a
    .model({ pessoa: a.string().required(), igreja: a.string(), data: a.date(), tipo: a.string(), obs: a.string(), origem: a.string() })
    .authorization((allow) => [allow.owner()]),

  /** Configuração pública do RCA (termo vigente e sistemas oficiais). O RCA edita; quem tem login lê. */
  Config: a
    .model({ chave: a.string().required(), dados: a.json(), atualizadoEm: a.datetime() })
    .identifier(['chave'])
    .authorization((allow) => [allow.group('RCA'), allow.authenticated().to(['read'])]),
  /** Dados lidos dos sistemas oficiais pelo agente (só o necessário para as regras). Só o dono lê. */
  Cruzamento: a
    .model({ fonte: a.string().required(), tipo: a.string().required(), nome: a.string(), igreja: a.string(), data: a.date(), extra: a.json(), lidoEm: a.datetime() })
    .authorization((allow) => [allow.owner()]),

  /** Registro de cada rodada do agente (data, sistemas, o que mudou, erros). Só o dono lê. */
  Rodada: a
    .model({ em: a.datetime().required(), status: a.string(), resumo: a.string(), detalhe: a.json() })
    .authorization((allow) => [allow.owner()]),

  /** Cofre: guardar/apagar a senha dos sistemas oficiais (nunca devolve a senha). Só o pastor (ADMIN). */
  cofreSistemas: a
    .query()
    .arguments({ acao: a.string().required(), email: a.string(), senha: a.string(), hora: a.string() })
    .returns(a.json())
    .authorization((allow) => [allow.group('ADMIN')])
    .handler(a.handler.function(cofreSistemas)),

  /** Motor SVP (Studio Visual Pro): IA do Ambiente do Desenvolvedor. acao: (vazio)=conversar | status | chaves. */
  motorSvp: a
    .query()
    .arguments({ mensagens: a.string(), layout: a.string(), blocos: a.string(), acao: a.string(), anthropic: a.string(), fal: a.string() })
    .returns(a.json())
    .authorization((allow) => [allow.groups(['DEV', 'ADMIN'])])
    .handler(a.handler.function(motorSvp)),

  /** Área da Equipe (#equipe): devolve só a autorização de quem chamou (ativo, revogado, vencido ou não autorizado). */
  meuAcesso: a
    .query()
    .returns(a.json())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(meuAcesso)),

  /** RCA: confere quem já criou conta (status) e faz o reset de senha com senha provisória (reset). Só o grupo RCA. */
  gestaoAcesso: a
    .query()
    .arguments({ acao: a.string().required(), email: a.string(), emails: a.string() })
    .returns(a.json())
    .authorization((allow) => [allow.group('RCA')])
    .handler(a.handler.function(gestaoAcesso)),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'userPool' },
});
