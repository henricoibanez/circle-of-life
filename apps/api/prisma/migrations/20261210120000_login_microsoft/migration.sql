-- Login com Microsoft e registro da última forma de login (decide a agenda).
CREATE TYPE "LoginMethod" AS ENUM ('google', 'microsoft', 'senha');

ALTER TABLE "users" ADD COLUMN "microsoftId" TEXT,
ADD COLUMN "lastLoginMethod" "LoginMethod";

CREATE UNIQUE INDEX "users_microsoftId_key" ON "users"("microsoftId");
