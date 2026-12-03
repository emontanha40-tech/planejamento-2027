// Ponte entre a AWS Lambda e o código do piloto (pasta piloto/, em JavaScript puro).
// @ts-ignore -- módulo JavaScript sem tipos
import { criarHandler } from '../../../piloto/lambda.mjs';
// @ts-ignore -- módulo JavaScript sem tipos
import { persistenciaDynamo } from '../../../piloto/persistencia-dynamo.mjs';

export const handler = criarHandler({
  persistencia: persistenciaDynamo(process.env.PILOTO_TABELA as string),
  senhaHash: process.env.PILOTO_SENHA_HASH as string,
});
