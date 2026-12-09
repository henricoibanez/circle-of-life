import type { AreaId, ArtVariant } from './areas';
import type { TrilhaDto } from './trilhas';

/** Uma pessoa como aparece nas listas sociais. */
export type PersonDto = { id: string; name: string; handle: string; photoUrl: string | null };

/** Relação de amizade entre mim e outra pessoa. */
export type FriendRelation = 'amigo' | 'enviado' | 'recebido' | null;

/** Resultado da busca de pessoas ao adicionar amigo. */
export type PersonSearchDto = PersonDto & { relation: FriendRelation; requestId: string | null };

/**
 * Mini-perfil mostrado ao tocar na foto de alguém (modal). Só traz o que é público.
 * Quando `blocked` é true, os números não vêm (a pessoa está bloqueada).
 */
export type MiniProfileDto = PersonDto & {
  bio: string;
  isMe: boolean;
  /** Eu bloqueei essa pessoa (mostra "Desbloquear"). */
  blocked: boolean;
  /** Dá para enviar pedido de amizade (não sou eu, ninguém bloqueou, ainda não há vínculo). */
  canAddFriend: boolean;
  relation: FriendRelation;
  requestId: string | null;
  /** Mês/ano de entrada (ISO), ex.: "membro desde". */
  memberSince: string;
  xpTotal: number;
  /** Épicos encerrados + iniciativas concluídas. */
  achievements: number;
  /** Até 3 áreas da vida em que a pessoa mais evoluiu (conquistas). */
  topAreas: AreaId[];
  /** Quantos amigos vocês têm em comum. */
  mutualFriends: number;
  /** Nomes de grupos em que vocês dois estão. */
  sharedGroups: string[];
};

export type FriendsDto = {
  friends: PersonDto[];
  /** Pedidos que outras pessoas me mandaram. */
  received: { id: string; person: PersonDto; createdAt: string }[];
  /** Pedidos que eu mandei e ainda não foram aceitos. */
  sent: { id: string; person: PersonDto; createdAt: string }[];
};

export type GroupDto = {
  id: string;
  name: string;
  description: string;
  area: AreaId;
  icon: string;
  art: ArtVariant;
  coverUrl: string | null;
  members: number;
  trilhas: number;
  /** Faço parte? Sou gestor? (`admin` = gestor do grupo.) */
  member: boolean;
  admin: boolean;
  /** Grupo privado: só entra quem um gestor aprovar ou quem aceitar um convite. */
  private: boolean;
  /** Meu pedido para entrar está aguardando ("pedido") ou recebi um convite ("convite"). */
  pending: GroupRequestKind | null;
};

export type GroupRequestKind = 'pedido' | 'convite';

/** Pedido ou convite pendente, como o gestor vê na aba Membros. */
export type GroupRequestDto = PersonDto & { createdAt: string };

/** Pessoa na busca para convidar: se já está no grupo, convidada, pediu para entrar ou banida. */
export type GroupInviteSearchDto = PersonDto & { status: 'membro' | 'convidado' | 'pediu' | 'banido' | null };

export type GroupListDto = {
  mine: GroupDto[];
  suggested: GroupDto[];
  /** Grupos que me convidaram (aceitar ou recusar). */
  invites: GroupDto[];
};

/**
 * Sugestões do Feed (faixas "Pessoas que você talvez conheça" e "Grupos para você").
 * Pessoas: amigos em comum e grupos em comum. Grupos (só públicos): amigos lá dentro,
 * área da vida em que você está trabalhando e movimento (posts do mês e membros).
 */
export type PersonSuggestionDto = PersonDto & {
  mutualFriends: number;
  sharedGroups: number;
  /** Um grupo em comum, para o texto "Também está em X". */
  groupName: string | null;
};

export type GroupSuggestionDto = GroupDto & {
  /** Quantos amigos seus estão no grupo. */
  friendsIn: number;
  /** A área do grupo está entre as que você está trabalhando (épicos em aberto). */
  areaMatch: boolean;
  /** Posts publicados no grupo nos últimos 30 dias. */
  recentPosts: number;
};

export type SuggestionsDto = { people: PersonSuggestionDto[]; groups: GroupSuggestionDto[] };

export type GroupDetailDto = GroupDto & {
  /** Num grupo privado, quem não é membro não vê a lista (vem vazia). */
  /** creator = é o dono do grupo (quem criou ou herdou a coroa). */
  memberList: (PersonDto & { role: 'admin' | 'member'; creator: boolean })[];
  /** Só para gestores: pedidos para entrar aguardando resposta. */
  requests: GroupRequestDto[];
  /** Só para gestores: convites enviados e ainda não respondidos. */
  invites: GroupRequestDto[];
  /** Posso escolher quem é gestor (o criador; se ele saiu, os gestores). */
  canManageGestores: boolean;
  /** Sou o dono (quem criou ou herdou): só o dono exclui o grupo (decisão do dono de 08/12/2026). */
  owner: boolean;
  /** Pessoas banidas do grupo (só preenchido para gestores, para poder desbanir). */
  bans: PersonDto[];
  trilhaList: TrilhaDto[];
  /** Gestor: todas as sugestões aguardando. Membro: as suas (em análise ou recusadas). */
  suggestions: TrilhaDto[];
};

// ---------- Fórum dos grupos ----------

export type TopicDto = {
  id: string;
  title: string;
  text: string;
  author: PersonDto;
  mine: boolean;
  replies: number;
  lastActivityAt: string;
  createdAt: string;
};

export type ReplyDto = { id: string; author: PersonDto; mine: boolean; text: string; createdAt: string };

/** Tópico aberto, com as respostas. `canModerate`: você é gestor do grupo. */
export type TopicDetailDto = TopicDto & { replyList: ReplyDto[]; canModerate: boolean };
