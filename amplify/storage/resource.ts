import { defineStorage } from '@aws-amplify/backend';

/** Anexos (fotos e PDFs): visitantes só enviam; só o ADMIN abre. */
export const storage = defineStorage({
  name: 'anexos',
  access: (allow) => ({
    'anexos/*': [
      allow.guest.to(['write']),
      allow.groups(['ADMIN']).to(['read', 'write', 'delete']),
    ],
    /* Mídia do app (imagens do carrossel e blocos): o DEV envia; todos veem. */
    'midia/*': [
      allow.groups(['DEV']).to(['read', 'write', 'delete']),
      allow.authenticated.to(['read']),
      allow.guest.to(['read']),
    ],
  }),
});
