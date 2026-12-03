import { defineStorage } from '@aws-amplify/backend';

/**
 * anexos/<pastor>/…  fotos, PDFs e áudios dos líderes: visitantes só enviam; leitura via link-anexo.
 * publico/…          fotos dos pastores: qualquer um vê; só o ADMIN envia.
 */
export const storage = defineStorage({
  name: 'anexos',
  access: (allow) => ({
    'anexos/*': [
      allow.guest.to(['write']),
      allow.groups(['ADMIN']).to(['read', 'write', 'delete']),
    ],
    'publico/*': [
      allow.guest.to(['read']),
      allow.authenticated.to(['read']),
      allow.groups(['ADMIN']).to(['read', 'write', 'delete']),
    ],
  }),
});
