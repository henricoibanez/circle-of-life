-- Pacotão de 10/12/2026: post sem conquista custa círculos; avisos de ofensiva em risco e de pessoa sugerida.
ALTER TYPE "GemReason" ADD VALUE 'post_avulso';
ALTER TYPE "NotificationType" ADD VALUE 'pessoa_sugerida';
ALTER TYPE "NotificationType" ADD VALUE 'ofensiva_risco';
