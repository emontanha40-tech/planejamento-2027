import { defineFunction } from '@aws-amplify/backend';

/** Motor SVP (Studio Visual Pro): IA do Ambiente do Desenvolvedor.
 *  As chaves ficam só no AWS Secrets Manager (planejamento-2027/motor-svp) — nunca no navegador nem no código.
 *  Sem chave cadastrada o deploy funciona normalmente; o app só pede para ligar o motor. */
export const motorSvp = defineFunction({
  name: 'motor-svp',
  entry: './handler.ts',
  runtime: 22,
  timeoutSeconds: 60,
  memoryMB: 512,
  environment: { SVP_MODELO: 'claude-sonnet-5-5' },
});
