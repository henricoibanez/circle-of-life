-- Visibilidade padrão dos posts e stories passa a ser "Somente amigos" para contas novas
-- (decisão do dono de 27/11/2026). Contas que já existem mantêm o que está salvo.
ALTER TABLE "users" ALTER COLUMN "defaultPostVisibility" SET DEFAULT 'amigos';
