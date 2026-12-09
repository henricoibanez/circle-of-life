import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { ORPHAN_WARN_ATTEMPTS, StorageService } from './storage.service';

/**
 * Arquivos que ficaram para trás (LGPD, item D2; decisão do dono de 08/12/2026): toda noite
 * o app tenta apagar de novo o que o storage recusou. Se um arquivo passa de 3 tentativas,
 * os admins recebem um aviso no sino (uma vez por arquivo). Ninguém precisa fazer nada na mão
 * enquanto o storage voltar a funcionar.
 */
@Injectable()
export class StorageOrphansService {
  private readonly log = new Logger(StorageOrphansService.name);

  constructor(
    private readonly storage: StorageService,
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async run() {
    const { removed, stuck } = await this.storage.retryOrphans();
    if (removed) this.log.log(`${removed} arquivos presos apagados na nova tentativa`);
    if (stuck.length) {
      const admins = await this.prisma.user.findMany({ where: { role: 'admin' }, select: { id: true } });
      const n = stuck.length;
      for (const a of admins)
        await this.notifications.notify({
          userId: a.id,
          type: 'arquivos_presos',
          title: n === 1 ? '1 arquivo não sai do storage' : `${n.toLocaleString('pt-BR')} arquivos não saem do storage`,
          body: `O app tentou apagar ${ORPHAN_WARN_ATTEMPTS} vezes e o storage recusou. Ele continua tentando toda noite; se não resolver, confira o storage (o motivo está no log da API).`,
          link: '/admin',
        });
      await this.prisma.storageOrphan.updateMany({ where: { key: { in: stuck.map(s => s.key) } }, data: { warnedAt: new Date() } });
      this.log.warn(`${n} arquivos presos há ${ORPHAN_WARN_ATTEMPTS} tentativas: ${stuck[0]!.lastError}`);
    }
    return { removed, stuck: stuck.length };
  }
}
