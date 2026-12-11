import { Injectable, Logger } from '@nestjs/common';
import type { LoginMethod } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** Erros de login ficam guardados por este tempo e depois são apagados sozinhos. */
export const LOGIN_FAILURE_KEEP_DAYS = 90;

/**
 * Registro dos erros de login (decisão do dono de 10/12/2026: "é importante saber"). Toda
 * tentativa de entrar que deu errado vira uma linha em login_failures, com o motivo e um
 * detalhe técnico, e também aparece nos registros da Vercel. Nunca guarda senha, código ou chave.
 * Se gravar falhar, o login segue (o registro não pode atrapalhar quem está entrando).
 */
@Injectable()
export class LoginLogService {
  private readonly logger = new Logger('LoginErro');

  constructor(private readonly prisma: PrismaService) {}

  async record(method: LoginMethod, reason: string, detail = '', email?: string | null) {
    const clean = detail.replace(/\s+/g, ' ').trim().slice(0, 500);
    this.logger.warn(`${method}: ${reason}${clean ? ` (${clean})` : ''}`);
    try {
      await this.prisma.loginFailure.create({ data: { method, reason, detail: clean, email: email?.trim().toLowerCase() || null } });
    } catch (e) {
      this.logger.error(`Não foi possível guardar o erro de login: ${(e as Error).message}`);
    }
  }
}
