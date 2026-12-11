import { timingSafeEqual } from 'node:crypto';
import { Controller, Get, Headers, Module, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Public } from '../common/decorators';
import type { Env } from '../config/env';
import { RateLimitService } from '../auth/rate-limit.service';
import { SessionModule } from '../auth/auth.module';
import { RodaModule, RodaService } from '../exercises/roda.module';
import { EngagementModule, EngagementService } from '../notifications/engagement.module';
import { NotificationsService } from '../notifications/notifications.service';
import { StoriesModule } from '../stories/stories.module';
import { StoriesService } from '../stories/stories.service';
import { StorageOrphansService } from '../storage/storage-orphans.service';

/**
 * Tarefas diárias chamadas de fora (na Vercel, pelo agendador "Cron Jobs", que
 * manda o CRON_SECRET no cabeçalho Authorization). Onde a API fica sempre ligada,
 * as mesmas tarefas já rodam sozinhas a cada hora (@nestjs/schedule).
 */
@Controller('cron')
class CronController {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly notifications: NotificationsService,
    private readonly stories: StoriesService,
    private readonly rate: RateLimitService,
    private readonly roda: RodaService,
    private readonly engagement: EngagementService,
    private readonly orphans: StorageOrphansService,
  ) {}

  @Public()
  @Get('daily')
  async daily(@Headers('authorization') auth?: string) {
    this.check(auth);
    await this.notifications.hourly();
    // Lembranças, dicas e aviso da Jornada (depois dos alertas, que têm prioridade no limite do dia).
    await this.engagement.hourly();
    // Roda da Vida: guarda a avaliação de quem mexeu nas notas e não registrou.
    await this.roda.autoSnapshots();
    const stories = await this.stories.cleanup();
    // Limpa contadores de limite com mais de um dia (a tabela não cresce à toa).
    await this.rate.pruneOlderThan(24 * 3600_000);
    // Arquivos que o storage não deixou apagar: tenta de novo e avisa os admins se travar.
    const arquivos = await this.orphans.run();
    return { ok: true, storiesApagados: stories, arquivosPresos: arquivos };
  }

  /** Noite (19h em Brasília): lembrete de quem está perto de perder a ofensiva. */
  @Public()
  @Get('evening')
  async evening(@Headers('authorization') auth?: string) {
    this.check(auth);
    return { ok: true, lembretesOfensiva: await this.engagement.evening() };
  }

  /** Só o agendador da Vercel (com o CRON_SECRET) chama estas rotas; sem o segredo, elas nem existem. */
  private check(auth?: string) {
    const secret = this.config.get('CRON_SECRET');
    if (!secret) throw new NotFoundException();
    const expected = Buffer.from(`Bearer ${secret}`);
    const got = Buffer.from(auth ?? '');
    if (got.length !== expected.length || !timingSafeEqual(got, expected)) throw new UnauthorizedException();
  }
}

@Module({ imports: [StoriesModule, SessionModule, RodaModule, EngagementModule], controllers: [CronController], providers: [StorageOrphansService] })
export class CronModule {}
