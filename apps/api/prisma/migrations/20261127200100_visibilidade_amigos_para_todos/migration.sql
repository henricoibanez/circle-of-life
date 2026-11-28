-- Quem estava em "Todo mundo" passa para "Somente amigos" (decisão do dono de 27/11/2026).
-- O app não sabe quem escolheu "Todo mundo" de propósito; quem quiser volta em Perfil → Privacidade.
-- Os posts e stories já publicados continuam como estão.
UPDATE "users" SET "defaultPostVisibility" = 'amigos' WHERE "defaultPostVisibility" = 'publico';
