/**
 * Donos fixos de cada ambiente. Quem entrar (ou criar conta) com um destes e-mails, pelo link do ambiente,
 * vira o dono dele na hora — e qualquer conta antiga presa no grupo é tirada. É o "reset" do login.
 * Para trocar o dono, mude o e-mail aqui e publique. Deixe vazio ('') para manter a regra antiga (só o 1º cadastro).
 */
export const DONOS: Record<'ADMIN' | 'DEV' | 'RCA', string> = {
  ADMIN: '',
  DEV: 'tainamontanha7@gmail.com',
  RCA: '',
};
