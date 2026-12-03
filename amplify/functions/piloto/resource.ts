import { defineFunction } from '@aws-amplify/backend';

/**
 * Piloto de segurança · Etapa 1 — ambiente de TESTE com dados fictícios.
 * O site inteiro pede senha (Basic Auth). Aqui fica só o HASH da senha, nunca a senha.
 */
export const piloto = defineFunction({
  name: 'piloto-etapa1',
  entry: './handler.ts',
  runtime: 22,
  memoryMB: 512,
  timeoutSeconds: 15,
  environment: {
    PILOTO_SENHA_HASH: 'e7bee20d5bc8a738f5ab66388c02fd1d87b1e955f3295861e1f3de7f9f6f0628',
  },
});
