import type { AreaId, ArtVariant } from './areas';

/**
 * Categoria da trilha: texto livre (decisão do dono de 28/11/2026). Ao digitar, o app sugere as
 * categorias que já existem, para não nascer "Livro", "livros" e "Leitura" para a mesma coisa.
 * A loja mostra como filtro só as mais usadas; as outras entram na busca.
 */
export type TrilhaCategory = string;
export const TRILHA_CATEGORY_MIN = 2;
export const TRILHA_CATEGORY_MAX = 40;
/** Quantas categorias (as mais usadas) viram filtro no topo da loja. */
export const TRILHA_CATEGORY_FILTERS = 8;
/** Sugestões de partida (as categorias antigas do protótipo), para a lista nunca começar vazia. */
export const TRILHA_CATEGORY_STARTERS = ['Relacionamento', 'Financeira', 'Saúde e bem-estar', 'Pessoal', 'Hobbies', 'Espiritualidade', 'Estudos'];

/** Arruma o que a pessoa digitou: sem espaços sobrando e com a primeira letra maiúscula. */
export const cleanCategory = (s: string) => {
  const t = s.replace(/\s+/g, ' ').trim().slice(0, TRILHA_CATEGORY_MAX);
  return t.charAt(0).toLocaleUpperCase('pt-BR') + t.slice(1);
};
/** Chave para comparar categorias: sem acento, sem maiúsculas e sem o "s" do plural ("Livros" = "livro"). */
export const categoryKey = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/s\b/g, '');

/** Categoria e quantas trilhas aprovadas da loja usam (GET /trilhas/categories). */
export type TrilhaCategoryDto = { name: string; count: number };

export type TrilhaStatus = 'pendente' | 'aprovada' | 'recusada' | 'despublicada';

export type TrilhaDto = {
  id: string;
  title: string;
  description: string;
  category: TrilhaCategory;
  /** Área principal do épico (capa e categoria): a primeira de `areas`. */
  area: AreaId;
  /** Todas as áreas do épico publicado. */
  areas: AreaId[];
  art: ArtVariant;
  color: string;
  coverText: string | null;
  coverUrl: string | null;
  /** Preço em gemas (0 = grátis). */
  priceGems: number;
  status: TrilhaStatus;
  rejectionReason: string | null;
  /** Nulo = trilha oficial do Circle of Life. */
  author: { name: string; handle: string } | null;
  tasksCount: number;
  downloads: number;
  favorite: boolean;
  /** Já baixou/comprou (importar de novo é grátis). */
  acquired: boolean;
  mine: boolean;
  /** Trilha de grupo (só os membros veem). Nulo = loja. */
  groupId: string | null;
  /** Cópia do grupo: id da trilha da loja de onde veio. */
  copiedFromId: string | null;
  createdAt: string;
};

/**
 * Detalhe: as tarefas do épico. `canReview`: pode aprovar ou recusar (admin do app na loja,
 * gestor no grupo). `canEdit`: gestor do grupo dono da trilha.
 */
export type TrilhaDetailDto = TrilhaDto & {
  tasks: string[];
  group: { id: string; name: string } | null;
  canReview: boolean;
  canEdit: boolean;
  /** Quem vê aprova esta trilha (admin do app na loja; gestor no grupo): a edição vale na hora. */
  reviewer: boolean;
};

/** Onde o épico baixado entra: numa iniciativa sua ou numa nova. */
export type TrilhaImportInput = { initiativeId: string } | { newInitiative: string };
