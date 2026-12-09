-- Aceite dos termos com versão e consentimento do "Me analise" (varredura de LGPD de 03/12/2026).
ALTER TABLE "users" ADD COLUMN "termsVersion" TEXT,
ADD COLUMN "aiConsentAt" TIMESTAMP(3);
