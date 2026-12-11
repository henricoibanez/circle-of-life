import type { GroupSuggestionDto, PersonSuggestionDto, SuggestionsDto } from '@circle/shared';
import { Injectable } from '@nestjs/common';
import type { User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { GroupsService } from './groups.service';
import { PeopleService, PERSON_SELECT } from './people.service';

/** Quantas sugestões de cada tipo vão para o Feed. */
const LIMIT = 10;
/** Janela do "movimento" de um grupo (posts recentes). */
const RECENT_DAYS = 30;

/**
 * Sugestões do Feed (decisão do dono de 01/12/2026).
 * Pessoas: amigos de amigos e quem está nos mesmos grupos. Ficam de fora quem já é amigo,
 * quem tem pedido pendente com você (nos dois sentidos) e bloqueios.
 * Grupos: só públicos, em que você não está, não foi banido e não tem convite pendente.
 * Ordem: amigos no grupo, depois área que você está trabalhando, depois movimento.
 * "Dispensar" (X) é só na tela: a sugestão some da faixa e pode voltar numa próxima vez.
 */
@Injectable()
export class SuggestionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly people: PeopleService,
    private readonly groups: GroupsService,
  ) {}

  async suggestions(me: User): Promise<SuggestionsDto> {
    const [friends, blocked, myGroups] = await Promise.all([
      this.people.friendIds(me.id),
      this.people.blockedIds(me.id),
      this.prisma.groupMember.findMany({ where: { userId: me.id }, select: { groupId: true } }).then(r => r.map(m => m.groupId)),
    ]);
    const [people, groups] = await Promise.all([this.peopleFor(me, friends, blocked, myGroups), this.groupsFor(me, friends, myGroups)]);
    return { people, groups };
  }

  /** Pessoas para sugerir (para o aviso "pessoa sugerida"), na mesma ordem da faixa do Feed. */
  async peopleOnly(userId: string): Promise<PersonSuggestionDto[]> {
    const [friends, blocked, myGroups] = await Promise.all([
      this.people.friendIds(userId),
      this.people.blockedIds(userId),
      this.prisma.groupMember.findMany({ where: { userId }, select: { groupId: true } }).then(r => r.map(m => m.groupId)),
    ]);
    return this.peopleFor({ id: userId }, friends, blocked, myGroups);
  }

  private async peopleFor(me: Pick<User, 'id'>, friends: string[], blocked: string[], myGroups: string[]): Promise<PersonSuggestionDto[]> {
    // Quem já tem qualquer vínculo comigo (amizade ou pedido pendente) não é sugerido.
    const links = await this.prisma.friendship.findMany({
      where: { OR: [{ requesterId: me.id }, { addresseeId: me.id }] },
      select: { requesterId: true, addresseeId: true },
    });
    const skip = new Set([me.id, ...blocked, ...links.map(l => (l.requesterId === me.id ? l.addresseeId : l.requesterId))]);

    const mutual = new Map<string, number>();
    if (friends.length) {
      const fof = await this.prisma.friendship.findMany({
        where: { status: 'accepted', OR: [{ requesterId: { in: friends } }, { addresseeId: { in: friends } }] },
        select: { requesterId: true, addresseeId: true },
      });
      const friendSet = new Set(friends);
      for (const f of fof) {
        // Cada amizade de um amigo meu conta 1 amigo em comum para a outra ponta.
        for (const [a, b] of [[f.requesterId, f.addresseeId], [f.addresseeId, f.requesterId]] as const) {
          if (friendSet.has(a) && !skip.has(b)) mutual.set(b, (mutual.get(b) ?? 0) + 1);
        }
      }
    }

    const shared = new Map<string, string[]>();
    if (myGroups.length) {
      const members = await this.prisma.groupMember.findMany({
        where: { groupId: { in: myGroups }, userId: { notIn: [...skip] } },
        select: { userId: true, group: { select: { name: true } } },
      });
      for (const m of members) shared.set(m.userId, [...(shared.get(m.userId) ?? []), m.group.name]);
    }

    const ranked = [...new Set([...mutual.keys(), ...shared.keys()])]
      .map(id => ({ id, mutual: mutual.get(id) ?? 0, groups: (shared.get(id) ?? []).sort((a, b) => a.localeCompare(b, 'pt-BR')) }))
      // Amigo em comum pesa mais que grupo em comum.
      .sort((a, b) => b.mutual * 2 + b.groups.length - (a.mutual * 2 + a.groups.length) || b.mutual - a.mutual)
      .slice(0, LIMIT);
    if (!ranked.length) return [];

    const rows = await this.prisma.user.findMany({ where: { id: { in: ranked.map(r => r.id) } }, select: PERSON_SELECT });
    const byId = new Map((await this.people.many(rows)).map(p => [p.id, p]));
    return ranked
      .filter(r => byId.has(r.id))
      .map(r => ({ ...byId.get(r.id)!, mutualFriends: r.mutual, sharedGroups: r.groups.length, groupName: r.groups[0] ?? null }));
  }

  private async groupsFor(me: User, friends: string[], myGroups: string[]): Promise<GroupSuggestionDto[]> {
    const since = new Date(Date.now() - RECENT_DAYS * 86_400_000);
    const [candidates, epics] = await Promise.all([
      this.prisma.group.findMany({
        where: {
          private: false,
          id: { notIn: myGroups },
          bans: { none: { userId: me.id } },
          requests: { none: { userId: me.id } },
        },
        include: this.groups.include(me.id),
      }),
      // "Áreas em que você está trabalhando" = as dos seus épicos ainda abertos.
      this.prisma.epic.findMany({ where: { userId: me.id, closedAt: null }, select: { area: true, areas: true } }),
    ]);
    if (!candidates.length) return [];
    const myAreas = new Set(epics.flatMap(e => (e.areas.length ? e.areas : [e.area])));
    const ids = candidates.map(g => g.id);

    const [friendRows, postRows] = await Promise.all([
      friends.length
        ? this.prisma.groupMember.groupBy({ by: ['groupId'], where: { groupId: { in: ids }, userId: { in: friends } }, _count: { _all: true } })
        : Promise.resolve([]),
      this.prisma.postGroup.groupBy({ by: ['groupId'], where: { groupId: { in: ids }, post: { createdAt: { gte: since } } }, _count: { _all: true } }),
    ]);
    const friendsIn = new Map(friendRows.map(r => [r.groupId, r._count._all]));
    const recent = new Map(postRows.map(r => [r.groupId, r._count._all]));

    const ranked = candidates
      .map(g => ({ g, friendsIn: friendsIn.get(g.id) ?? 0, areaMatch: myAreas.has(g.area), recentPosts: recent.get(g.id) ?? 0 }))
      .sort(
        (a, b) =>
          b.friendsIn - a.friendsIn ||
          Number(b.areaMatch) - Number(a.areaMatch) ||
          b.recentPosts - a.recentPosts ||
          b.g._count.members - a.g._count.members ||
          a.g.name.localeCompare(b.g.name, 'pt-BR'),
      )
      .slice(0, LIMIT);
    return Promise.all(ranked.map(async r => ({ ...(await this.groups.toDto(r.g)), friendsIn: r.friendsIn, areaMatch: r.areaMatch, recentPosts: r.recentPosts })));
  }
}
