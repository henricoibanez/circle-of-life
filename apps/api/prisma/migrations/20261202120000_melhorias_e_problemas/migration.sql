-- CreateEnum
CREATE TYPE "FeedbackKind" AS ENUM ('melhoria', 'problema');

-- CreateEnum
CREATE TYPE "FeedbackStatus" AS ENUM ('conversando', 'enviado', 'aprovado', 'recusado', 'desenvolvimento', 'publicado');

-- CreateEnum
CREATE TYPE "FeedbackRole" AS ENUM ('pessoa', 'ia');

-- AlterEnum
ALTER TYPE "FilePurpose" ADD VALUE 'feedback';

-- AlterEnum
ALTER TYPE "GemReason" ADD VALUE 'melhoria';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'melhoria_nova';
ALTER TYPE "NotificationType" ADD VALUE 'melhoria_aprovada';
ALTER TYPE "NotificationType" ADD VALUE 'melhoria_recusada';
ALTER TYPE "NotificationType" ADD VALUE 'melhoria_desenvolvimento';
ALTER TYPE "NotificationType" ADD VALUE 'melhoria_publicada';

-- CreateTable
CREATE TABLE "feedbacks" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "FeedbackKind" NOT NULL,
    "title" TEXT NOT NULL,
    "status" "FeedbackStatus" NOT NULL DEFAULT 'conversando',
    "summary" TEXT NOT NULL DEFAULT '',
    "context" JSONB,
    "fileIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "reason" TEXT NOT NULL DEFAULT '',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feedbacks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback_messages" (
    "id" TEXT NOT NULL,
    "feedbackId" TEXT NOT NULL,
    "role" "FeedbackRole" NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback_supports" (
    "feedbackId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_supports_pkey" PRIMARY KEY ("feedbackId","userId")
);

-- CreateIndex
CREATE INDEX "feedbacks_userId_createdAt_idx" ON "feedbacks"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "feedbacks_status_sentAt_idx" ON "feedbacks"("status", "sentAt");

-- CreateIndex
CREATE INDEX "feedback_messages_feedbackId_createdAt_idx" ON "feedback_messages"("feedbackId", "createdAt");

-- CreateIndex
CREATE INDEX "feedback_supports_userId_idx" ON "feedback_supports"("userId");

-- AddForeignKey
ALTER TABLE "feedbacks" ADD CONSTRAINT "feedbacks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedbacks" ADD CONSTRAINT "feedbacks_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_messages" ADD CONSTRAINT "feedback_messages_feedbackId_fkey" FOREIGN KEY ("feedbackId") REFERENCES "feedbacks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_supports" ADD CONSTRAINT "feedback_supports_feedbackId_fkey" FOREIGN KEY ("feedbackId") REFERENCES "feedbacks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_supports" ADD CONSTRAINT "feedback_supports_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

