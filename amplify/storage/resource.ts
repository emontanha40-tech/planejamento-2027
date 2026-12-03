import { defineStorage } from '@aws-amplify/backend';

/** Anexos (fotos e PDFs): visitantes só enviam; só o ADMIN abre. */
export const storage = defineStorage({
  name: 'anexos',
  access: (allow) => ({
    'anexos/*': [
      allow.guest.to(['write']),
      allow.groups(['ADMIN']).to(['read', 'write', 'delete']),
    ],
  }),
});
