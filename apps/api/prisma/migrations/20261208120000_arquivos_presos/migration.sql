-- Arquivos que o storage não deixou apagar: o app tenta de novo toda noite e avisa os
-- admins depois de 3 tentativas (LGPD, item D2; decisão do dono de 08/12/2026).
ALTER TYPE "NotificationType" ADD VALUE 'arquivos_presos';

CREATE TABLE "storage_orphans" (
    "key" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "lastError" TEXT NOT NULL DEFAULT '',
    "warnedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "storage_orphans_pkey" PRIMARY KEY ("key")
);
