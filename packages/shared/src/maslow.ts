/**
 * Pirâmide de Maslow: níveis e itens do protótipo (constante MASLOW).
 * Cada item: [nome, descrição, é "no trabalho"?]. O banco guarda só quais
 * itens foram marcados, pela chave "nivel-indice" (ex.: "fis-0").
 */

export type MaslowLevelId = 'aut' | 'est' | 'soc' | 'seg' | 'fis';

export type MaslowLevel = {
  id: MaslowLevelId;
  name: string;
  short?: string;
  icon: string;
  color: string;
  desc: string;
  items: [string, string, boolean][];
};

/**
 * Do topo (autorrealização) para a base (fisiológicas). Itens da folha da Pirâmide do método
 * (decisão do dono de 11/11/2026), sem descrição. A posição de cada item é a chave guardada no
 * banco: para mudar a lista, crie uma migration que leve as marcações para as posições novas
 * (como a 20261111190000_maslow_itens_do_metodo).
 */
export const MASLOW: MaslowLevel[] = [
  { id: 'aut', name: 'Autorrealização', icon: 'star', color: '#8b5cf6', desc: 'Fazer aquilo que só você faria.', items: [['Educação', '', false], ['Religião', '', false], ['Passatempos', '', false], ['Crescimento pessoal', '', false], ['Trabalho desafiante', '', true], ['Diversidade e autonomia', '', true], ['Participação nas decisões', '', true], ['Crescimento pessoal', '', true]] },
  { id: 'est', name: 'Estima', icon: 'award', color: '#3b82f6', desc: 'Ser reconhecido e se reconhecer.', items: [['Aprovação da família', '', false], ['Aprovação dos amigos', '', false], ['Reconhecimento da comunidade', '', false], ['Reconhecimento', '', true], ['Responsabilidade', '', true], ['Orgulho e reconhecimento', '', true], ['Promoções', '', true]] },
  { id: 'soc', name: 'Sociais', icon: 'users', color: '#22a35a', desc: 'Pertencer, ser acolhido, ter com quem contar.', items: [['Família', '', false], ['Amigos', '', false], ['Grupos sociais', '', false], ['Comunidade', '', false], ['Amizade dos colegas', '', true], ['Interação com clientes', '', true], ['Chefe amigável', '', true]] },
  { id: 'seg', name: 'Segurança', icon: 'shield', color: '#f59e0b', desc: 'Estabilidade, proteção e previsibilidade.', items: [['Liberdade', '', false], ['Segurança da violência', '', false], ['Ausência de poluição', '', false], ['Ausência de guerras', '', false], ['Trabalho seguro', '', true], ['Remuneração e benefícios', '', true], ['Permanência no emprego', '', true]] },
  { id: 'fis', name: 'Necessidades Fisiológicas', short: 'Fisiológicas', icon: 'houseH', color: '#ef4444', desc: 'Necessidades básicas para sobrevivência e bem-estar físico.', items: [['Comida', '', false], ['Água', '', false], ['Sexo', '', false], ['Sono e repouso', '', false], ['Horário de trabalho', '', true], ['Intervalo de descanso', '', true], ['Conforto físico', '', true]] },
];

export const maslowItemKey = (level: MaslowLevelId, index: number) => `${level}-${index}`;

export const MASLOW_ITEM_KEYS = MASLOW.flatMap(m => m.items.map((_, i) => maslowItemKey(m.id, i)));

export type MaslowDto = { checks: string[]; notes: { id: string; level: MaslowLevelId; text: string; createdAt: string }[] };

/** Percentual (0 a 1) de itens marcados em um nível. */
export function maslowLevelPct(checks: Set<string>, level: MaslowLevelId) {
  const m = MASLOW.find(x => x.id === level)!;
  return m.items.filter((_, i) => checks.has(maslowItemKey(level, i))).length / m.items.length;
}

/** Quanto do nível precisa estar atendido para considerar que a pessoa "passou" por ele. */
export const MASLOW_LEVEL_DONE = 0.7;

/**
 * Nível atual: subindo da base (fisiológicas) para o topo, é o primeiro nível
 * que ainda não está pelo menos 70% atendido — o degrau em que a pessoa está
 * trabalhando. Com todos atendidos, é a autorrealização.
 */
export function maslowCurrentLevel(checks: Set<string>) {
  const fromBase = [...MASLOW].reverse();
  return fromBase.find(m => maslowLevelPct(checks, m.id) < MASLOW_LEVEL_DONE) ?? MASLOW[0]!;
}
