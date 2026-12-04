import { defineFunction, secret } from '@aws-amplify/backend';

/** Motor SVP (Studio Visual Pro): chat de IA do Estúdio do app. As chaves ficam só na AWS, nunca no navegador. */
export const motorSvp = defineFunction({
  name: 'motor-svp',
  entry: './handler.ts',
  runtime: 22,
  timeoutSeconds: 30,
  memoryMB: 512,
  environment: {
    ANTHROPIC_API_KEY: secret('ANTHROPIC_API_KEY'),
    FAL_KEY: secret('FAL_KEY'),
    SVP_MODELO: 'claude-sonnet-5-5',
  },
});
