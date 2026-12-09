/**
 * Termos, privacidade e consentimentos (varredura de LGPD de 03/12/2026, docs/lgpd-varredura.md).
 */

/**
 * Versão dos termos de uso e da política de privacidade. Ao mudar o texto de forma
 * importante, troque a data: na próxima entrada, todo mundo aceita de novo.
 */
export const TERMS_VERSION = '2026-12-08';

/** Idade mínima para usar o app (decisão do dono de 03/12/2026). */
export const MIN_AGE = 18;

/** Texto do aceite, igual no cadastro e na tela de "antes de continuar". */
export const TERMS_ACCEPT_LABEL = `Li e aceito os termos de uso e a política de privacidade, e tenho ${MIN_AGE} anos ou mais.`;

/**
 * Responsável pelos dados (controlador) e contato de privacidade (encarregado),
 * mostrados na política de privacidade (decisão do dono de 03/12/2026: por enquanto, ele).
 */
export const DATA_CONTROLLER = 'Henrico Ibanez';
/** E-mail de privacidade (ainda não há; decisão do dono de 08/12/2026). Vazio = a política indica o contato genérico. */
export const PRIVACY_CONTACT = '';
