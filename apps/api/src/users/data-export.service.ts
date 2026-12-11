import {
  AREA,
  type AreaId,
  type DataExportDto,
  type ExportCell,
  type ExportColumn,
  type ExportSheet,
  FEEDBACK_KIND_LABEL,
  FEEDBACK_STATUS_LABEL,
  MASLOW,
  maslowItemKey,
  PRIORITY_LABEL,
  STATUS_LABEL,
} from '@circle/shared';
import { Injectable } from '@nestjs/common';
import { htmlToText } from '../analysis/analysis-input';
import type { User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

/** Os links das fotos e arquivos valem 7 dias (o máximo do protocolo S3). */
const LINK_DAYS = 7;

const VISIBILITY: Record<string, string> = { publico: 'Todo mundo', amigos: 'Somente amigos', privado: 'Privado' };
const XP_REASON: Record<string, string> = {
  task: 'Tarefa concluída',
  check: 'Item de checklist',
  epic: 'Épico encerrado',
  iniciativa: 'Iniciativa concluída',
  sprint: 'Sprint encerrada',
  roda: 'Avaliação da Roda da Vida',
  sonho: 'Sonho realizado',
  post: 'Post',
  story: 'Story',
  comentario: 'Comentário',
  trilha_download: 'Trilha baixada por alguém',
  trilha_compra: 'Compra de trilha',
  primeiros_passos: 'Concluir minha jornada',
  rede_social: 'Rede social',
};
const GEM_REASON: Record<string, string> = {
  jornada: 'Concluir minha jornada',
  sprint: 'Sprint encerrada com tudo pronto',
  ofensiva: 'Ofensiva (abrir o app)',
  trilha_compra: 'Compra de trilha',
  rede_social: 'Liberar a rede social',
  pesquisa: 'Pesquisa rápida',
  melhoria: 'Pedido de melhoria publicado',
  post_avulso: 'Post sem vínculo',
};
const PURPOSE: Record<string, string> = {
  avatar: 'Foto do perfil',
  dream: 'Sonho',
  task: 'Anexo de tarefa',
  post: 'Post',
  story: 'Story',
  group: 'Capa de grupo',
  trilha: 'Capa de trilha',
  feedback: 'Print de melhoria',
};

const iso = (d: Date | null | undefined) => d?.toISOString() ?? null;
const areas = (list: readonly string[] | null | undefined) => (list ?? []).map(a => AREA[a as AreaId]?.name ?? a).join(', ');
const yes = (b: boolean) => (b ? 'Sim' : 'Não');
const col = (title: string, width: number, type?: ExportColumn['type']): ExportColumn => ({ title, width, type });

/**
 * "Baixar meus dados" (LGPD; decisão do dono de 08/12/2026): tudo o que a pessoa criou ou
 * que o app guarda sobre ela, em abas. Dados de outras pessoas entram só como nome e @ID
 * (amigos, grupos). O site transforma isto em Excel.
 */
@Injectable()
export class DataExportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async build(user: User): Promise<DataExportDto> {
    const id = user.id;
    const p = this.prisma;
    const [
      necro,
      rodaScores,
      rodaSnaps,
      maslowChecks,
      maslowNotes,
      dreams,
      initiatives,
      epics,
      tasks,
      sprints,
      analyses,
      posts,
      comments,
      friendships,
      memberships,
      topics,
      replies,
      trilhas,
      feedbacks,
      xp,
      gems,
      days,
      files,
    ] = await Promise.all([
      p.necrologio.findUnique({ where: { userId: id } }),
      p.rodaScore.findMany({ where: { userId: id } }),
      p.rodaSnapshot.findMany({ where: { userId: id }, orderBy: { createdAt: 'asc' } }),
      p.maslowCheck.findMany({ where: { userId: id } }),
      p.maslowNote.findMany({ where: { userId: id }, orderBy: { createdAt: 'asc' } }),
      p.dream.findMany({ where: { userId: id }, orderBy: { position: 'asc' } }),
      p.initiative.findMany({ where: { userId: id }, orderBy: { position: 'asc' } }),
      p.epic.findMany({ where: { userId: id }, orderBy: { position: 'asc' }, include: { initiative: { select: { title: true } } } }),
      p.task.findMany({
        where: { userId: id },
        orderBy: [{ epicId: 'asc' }, { position: 'asc' }],
        include: {
          epic: { select: { title: true, initiative: { select: { title: true } } } },
          checklist: { orderBy: { position: 'asc' } },
          sprint: { select: { number: true, name: true } },
          attachments: { include: { file: { select: { name: true } } } },
        },
      }),
      p.sprint.findMany({ where: { userId: id }, orderBy: { number: 'asc' } }),
      p.analysisReport.findMany({ where: { userId: id }, orderBy: { createdAt: 'asc' } }),
      p.post.findMany({ where: { authorId: id }, orderBy: { createdAt: 'asc' }, include: { _count: { select: { likes: true, comments: true, media: true } } } }),
      p.comment.findMany({ where: { authorId: id }, orderBy: { createdAt: 'asc' } }),
      p.friendship.findMany({
        where: { OR: [{ requesterId: id }, { addresseeId: id }] },
        include: { requester: { select: { name: true, handle: true } }, addressee: { select: { name: true, handle: true } } },
      }),
      p.groupMember.findMany({ where: { userId: id }, include: { group: { select: { name: true, private: true } } } }),
      p.groupTopic.findMany({ where: { authorId: id }, orderBy: { createdAt: 'asc' }, include: { group: { select: { name: true } } } }),
      p.groupReply.findMany({ where: { authorId: id }, orderBy: { createdAt: 'asc' }, include: { topic: { select: { title: true } } } }),
      p.trilha.findMany({ where: { authorId: id }, orderBy: { createdAt: 'asc' }, include: { _count: { select: { tasks: true } } } }),
      p.feedback.findMany({ where: { userId: id }, orderBy: { createdAt: 'asc' } }),
      p.xpEvent.findMany({ where: { userId: id }, orderBy: { createdAt: 'asc' } }),
      p.gemEvent.findMany({ where: { userId: id }, orderBy: { createdAt: 'asc' } }),
      p.userLoginDay.findMany({ where: { userId: id }, orderBy: { day: 'asc' } }),
      p.file.findMany({ where: { userId: id, status: 'ready' }, orderBy: { createdAt: 'asc' } }),
    ]);

    const link = (key: string, name?: string) => this.storage.downloadUrl(key, LINK_DAYS * 86_400, name);
    const fileLinks = new Map(await Promise.all(files.map(async f => [f.id, await link(f.key, f.name)] as const)));
    const AREA_IDS = Object.keys(AREA) as AreaId[];

    const sheets: ExportSheet[] = [
      {
        name: 'Conta',
        about: 'Seus dados de cadastro, XP, círculos e escolhas de privacidade.',
        columns: [col('Campo', 34), col('Valor', 60, 'long')],
        rows: [
          ['Nome', user.name],
          ['@ID', `@${user.handle}`],
          ['E-mail', user.email],
          ['Bio', user.bio],
          ['Entrou com o Google', yes(Boolean(user.googleId))],
          ['Entrou com a Microsoft', yes(Boolean(user.microsoftId))],
          ['Tem senha', yes(Boolean(user.passwordHash))],
          ['Papel', user.role === 'admin' ? 'Administrador' : 'Participante'],
          ['Conta criada em', iso(user.createdAt)],
          ['Fuso horário', user.timezone],
          ['XP', user.xpTotal],
          ['Círculos', user.gems],
          ['Visibilidade padrão dos posts', VISIBILITY[user.defaultPostVisibility] ?? user.defaultPostVisibility],
          ['Aceitou os termos em', iso(user.termsAcceptedAt)],
          ['Versão dos termos aceita', user.termsVersion],
          ['Concordou com a IA do Me analise em', iso(user.aiConsentAt)],
          ['Concluiu a Jornada em', iso(user.journeyFinishedAt)],
        ],
      },
      {
        name: 'Necrológio',
        about: 'O texto do seu necrológio, um parágrafo por linha.',
        columns: [col('Texto', 110, 'long')],
        rows: htmlToText(necro?.html ?? '')
          .split('\n')
          .map(l => l.trim())
          .filter(Boolean)
          .map(l => [l]),
      },
      {
        name: 'Roda da Vida',
        about: 'As notas de hoje (primeira linha) e cada avaliação registrada, de 0 a 10 por área.',
        columns: [col('Data', 18, 'datetime'), ...AREA_IDS.map(a => col(AREA[a].name, 14, 'number')), col('Média', 10, 'number')],
        rows: [
          ['Notas atuais', ...AREA_IDS.map(a => rodaScores.find(s => s.area === a)?.score ?? null), null],
          ...rodaSnaps.map(s => {
            const scores = (s.scores ?? {}) as Record<string, number>;
            const vals = AREA_IDS.map(a => (typeof scores[a] === 'number' ? scores[a] : null));
            const nums = vals.filter((v): v is number => v !== null);
            return [iso(s.createdAt), ...vals, nums.length ? Math.round((nums.reduce((x, y) => x + y, 0) / nums.length) * 10) / 10 : null];
          }),
        ] as ExportCell[][],
      },
      {
        name: 'Pirâmide de Maslow',
        about: 'Cada item da pirâmide e se você marcou como atendido.',
        columns: [col('Nível', 26), col('Item', 34), col('Onde', 18), col('Atendido', 10), col('Marcado em', 18, 'datetime')],
        rows: MASLOW.flatMap(level =>
          level.items.map(([item, , work], i) => {
            const check = maslowChecks.find(c => c.itemKey === maslowItemKey(level.id, i));
            return [level.name, item, work ? 'No trabalho' : 'Fora do trabalho', yes(Boolean(check)), iso(check?.checkedAt)];
          }),
        ),
      },
      {
        name: 'Reflexões da Pirâmide',
        about: 'O que você escreveu nas reflexões de cada nível da pirâmide.',
        columns: [col('Nível', 26), col('Reflexão', 80, 'long'), col('Criada em', 18, 'datetime')],
        rows: maslowNotes.map(n => [MASLOW.find(l => l.id === n.level)?.name ?? n.level, n.text, iso(n.createdAt)]),
      },
      {
        name: 'Sonhos',
        about: 'Seu quadro de visualização. O link da imagem funciona por alguns dias.',
        columns: [col('Sonho', 50, 'long'), col('Área', 24), col('Criado em', 14, 'date'), col('Realizado em', 14, 'date'), col('Imagem', 40, 'link')],
        rows: dreams.map(d => [d.text, areas([d.area]), iso(d.createdAt), iso(d.doneAt), d.imageFileId ? (fileLinks.get(d.imageFileId) ?? null) : null]),
      },
      {
        name: 'Iniciativas',
        about: 'Suas iniciativas (objetivos de alto nível).',
        columns: [col('Iniciativa', 40), col('Descrição', 60, 'long'), col('Áreas', 40, 'long'), col('Objetivo Master', 12), col('Concluída em', 14, 'date'), col('Criada em', 14, 'date')],
        rows: initiatives.map(i => [i.title, i.description, areas(i.areas), yes(i.isMaster), iso(i.completedAt), iso(i.createdAt)]),
      },
      {
        name: 'Épicos',
        about: 'Seus épicos, com a iniciativa de cada um.',
        columns: [col('Épico', 40), col('Iniciativa', 34), col('Descrição', 60, 'long'), col('Áreas', 40, 'long'), col('Encerrado em', 14, 'date'), col('Criado em', 14, 'date')],
        rows: epics.map(e => [e.title, e.initiative.title, e.description, areas(e.areas.length ? e.areas : [e.area]), iso(e.closedAt), iso(e.createdAt)]),
      },
      {
        name: 'Tarefas',
        about: 'Todas as suas tarefas, com status, prazo, checklist e nomes dos anexos.',
        columns: [
          col('Tarefa', 40),
          col('Épico', 30),
          col('Iniciativa', 30),
          col('Status', 12),
          col('Prioridade', 11),
          col('Prazo', 12, 'date'),
          col('Concluída em', 14, 'date'),
          col('Sprint', 16),
          col('Áreas', 36, 'long'),
          col('Descrição', 60, 'long'),
          col('Checklist', 50, 'long'),
          col('Anexos', 36, 'long'),
          col('Criada em', 14, 'date'),
        ],
        rows: tasks.map(t => [
          t.title,
          t.epic.title,
          t.epic.initiative.title,
          STATUS_LABEL[t.status],
          PRIORITY_LABEL[t.priority],
          t.dueDate ? t.dueDate.toISOString().slice(0, 10) : null,
          iso(t.doneAt),
          t.sprint ? t.sprint.name.trim() || `Sprint ${t.sprint.number}` : null,
          areas(t.areas),
          t.description,
          t.checklist.map(c => `${c.done ? '[x]' : '[ ]'} ${c.text}`).join('\n'),
          t.attachments.map(a => a.file.name).join('\n'),
          iso(t.createdAt),
        ]),
      },
      {
        name: 'Sprints',
        about: 'Suas sprints, com datas e quantas tarefas ficaram prontas.',
        columns: [col('Sprint', 20), col('Objetivo', 50, 'long'), col('Duração (dias)', 14, 'number'), col('Início', 14, 'date'), col('Fim previsto', 14, 'date'), col('Encerrada em', 14, 'date'), col('Prontas', 10, 'number'), col('Total', 10, 'number')],
        rows: sprints.map(s => [s.name.trim() || `Sprint ${s.number}`, s.description, s.length || null, iso(s.startAt), iso(s.plannedEnd), iso(s.closedAt), s.doneCount, s.totalCount]),
      },
      {
        name: 'Análises',
        about: 'Suas análises do "Me analise": o retrato, o índice de alinhamento e a pergunta para levar.',
        columns: [col('Data', 18, 'datetime'), col('Índice de alinhamento', 14, 'number'), col('Retrato', 80, 'long'), col('Pergunta para levar', 50, 'long'), col('Próximos 7 dias', 60, 'long')],
        rows: analyses.map(a => {
          const d = (a.details ?? {}) as { pergunta?: string; proximos7dias?: string[] };
          return [iso(a.createdAt), a.geral, a.visao, d.pergunta ?? '', (d.proximos7dias ?? []).map(x => `• ${x}`).join('\n')];
        }),
      },
      {
        name: 'Posts',
        about: 'Seus posts no feed.',
        columns: [col('Data', 18, 'datetime'), col('Título', 30), col('Texto', 70, 'long'), col('Áreas', 36, 'long'), col('Quem vê', 16), col('Fotos e vídeos', 10, 'number'), col('Curtidas', 10, 'number'), col('Comentários', 12, 'number')],
        rows: posts.map(x => [iso(x.createdAt), x.title, x.text, areas(x.areas), VISIBILITY[x.visibility] ?? x.visibility, x._count.media, x._count.likes, x._count.comments]),
      },
      {
        name: 'Comentários',
        about: 'Os comentários que você escreveu.',
        columns: [col('Data', 18, 'datetime'), col('Comentário', 90, 'long')],
        rows: comments.map(c => [iso(c.createdAt), c.text]),
      },
      {
        name: 'Amigos',
        about: 'Suas amizades e pedidos (só o nome e o @ID das outras pessoas).',
        columns: [col('Nome', 30), col('@ID', 22), col('Situação', 22), col('Desde', 14, 'date')],
        rows: friendships.map(f => {
          const other = f.requesterId === id ? f.addressee : f.requester;
          const status = f.status === 'accepted' ? 'Amigos' : f.requesterId === id ? 'Pedido enviado' : 'Pedido recebido';
          return [other.name, `@${other.handle}`, status, iso(f.acceptedAt ?? f.createdAt)];
        }),
      },
      {
        name: 'Grupos',
        about: 'Os grupos de que você participa.',
        columns: [col('Grupo', 36), col('Tipo', 12), col('Papel', 12), col('Entrou em', 14, 'date')],
        rows: memberships.map(m => [m.group.name, m.group.private ? 'Privado' : 'Público', m.role === 'admin' ? 'Gestor' : 'Membro', iso(m.joinedAt)]),
      },
      {
        name: 'Fórum',
        about: 'Tópicos e respostas que você escreveu nos fóruns dos grupos.',
        columns: [col('Data', 18, 'datetime'), col('Tipo', 10), col('Grupo ou tópico', 36), col('Título', 36), col('Texto', 70, 'long')],
        rows: [
          ...topics.map(t => [iso(t.createdAt), 'Tópico', t.group.name, t.title, t.text]),
          ...replies.map(r => [iso(r.createdAt), 'Resposta', r.topic.title, '', r.text]),
        ].sort((a, b) => String(a[0]).localeCompare(String(b[0]))) as ExportCell[][],
      },
      {
        name: 'Trilhas publicadas',
        about: 'As trilhas que você publicou na loja ou em grupos.',
        columns: [col('Trilha', 36), col('Categoria', 20), col('Descrição', 60, 'long'), col('Situação', 14), col('Preço (círculos)', 14, 'number'), col('Tarefas', 10, 'number'), col('Criada em', 14, 'date')],
        rows: trilhas.map(t => [t.title, t.category, t.description, t.status, t.priceGems, t._count.tasks, iso(t.createdAt)]),
      },
      {
        name: 'Melhorias e problemas',
        about: 'Os pedidos que você mandou em Melhorias e problemas.',
        columns: [col('Data', 18, 'datetime'), col('Tipo', 12), col('Título', 40), col('Situação', 18), col('Resumo', 70, 'long')],
        rows: feedbacks.map(f => [iso(f.createdAt), FEEDBACK_KIND_LABEL[f.kind], f.title, FEEDBACK_STATUS_LABEL[f.status], f.summary]),
      },
      {
        name: 'Extrato de XP',
        about: 'Cada ganho e estorno de XP.',
        columns: [col('Data', 18, 'datetime'), col('Motivo', 34), col('XP', 10, 'number')],
        rows: xp.map(e => [iso(e.createdAt), XP_REASON[e.reason] ?? e.reason, e.amount]),
      },
      {
        name: 'Extrato de círculos',
        about: 'Cada ganho e gasto de círculos.',
        columns: [col('Data', 18, 'datetime'), col('Motivo', 34), col('Círculos', 10, 'number')],
        rows: gems.map(e => [iso(e.createdAt), GEM_REASON[e.reason] ?? e.reason, e.amount]),
      },
      {
        name: 'Acessos',
        about: 'Os dias em que você abriu o app (usados na ofensiva).',
        columns: [col('Dia', 14, 'date')],
        rows: days.map(d => [d.day]),
      },
      {
        name: 'Fotos e arquivos',
        about: `Todas as fotos, vídeos e documentos que você enviou. Os links funcionam por ${LINK_DAYS} dias.`,
        columns: [col('Nome', 36), col('Onde', 20), col('Tipo', 22), col('Tamanho (KB)', 12, 'number'), col('Enviado em', 18, 'datetime'), col('Link', 50, 'link')],
        rows: files.map(f => [f.name, PURPOSE[f.purpose] ?? f.purpose, f.mime, Math.round(f.size / 1024), iso(f.createdAt), fileLinks.get(f.id) ?? null]),
      },
    ];

    return { generatedAt: new Date().toISOString(), name: user.name, linkDays: LINK_DAYS, sheets };
  }
}
