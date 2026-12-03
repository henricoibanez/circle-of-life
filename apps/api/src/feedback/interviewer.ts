import { FEEDBACK_KIND_LABEL, FEEDBACK_LIMITS, type FeedbackContext, type FeedbackKind } from '@circle/shared';

/** Uma fala da conversa, como a IA recebe. */
export type Turn = { role: 'pessoa' | 'ia'; text: string };

export type InterviewInput = { kind: FeedbackKind; title: string; turns: Turn[]; context?: FeedbackContext | null };

/**
 * Resposta da IA a cada fala da pessoa: a próxima pergunta, ou o fechamento com o PRD
 * (`prd` preenchido = a IA já entendeu o suficiente e a tela destaca "Enviar pedido").
 */
export type InterviewReply = { reply: string; prd: string };

/** Quem faz a entrevista: simulada (AI_MODE=mock) ou o agente do AFL (etapa 2). */
export interface Interviewer {
  next(input: InterviewInput): Promise<InterviewReply>;
  /** PRD na hora de enviar, quando a pessoa toca em "Enviar agora" antes do fim. */
  prd(input: InterviewInput): Promise<string>;
}

/** Palavras que indicam um problema (e não uma ideia de melhoria). */
const PROBLEM_WORDS = /\b(erro|bug|trav|n[aã]o (funciona|abre|carrega|salva|aparece|consigo)|sumiu|quebr|problema|falh|crash|fecha sozinh|lento|demor)/i;

/** Tipo provável pelo texto, quando a pessoa não escolheu. */
export const guessKind = (text: string): FeedbackKind => (PROBLEM_WORDS.test(text) ? 'problema' : 'melhoria');

/** Telas do app, citadas na pergunta "em qual tela" (para a pessoa não precisar adivinhar os nomes). */
export const SCREENS = 'Feed, Board (quadro), Sprint, Backlog, Detalhe da tarefa, Roda da Vida, Maslow, Quadro de visualização, Necrológio, Me analise, Relatórios, Loja de trilhas, Grupos, Perfil ou Configurações';

/**
 * Pontos que a entrevista precisa cobrir para virar um PRD (decisão do dono de 02/12/2026:
 * a primeira versão era básica demais). Cada ponto vira uma seção do PRD.
 */
export type Slot = { key: string; section: string; question: string; short?: boolean };

export const SLOTS: Record<FeedbackKind, Slot[]> = {
  melhoria: [
    { key: 'dor', section: 'Problema que resolve', question: 'Que dificuldade do seu dia a dia isso resolveria? Conte uma situação real em que você sentiu falta disso.' },
    { key: 'tela', section: 'Onde fica no app', question: `Em qual tela você imagina isso? Por exemplo: ${SCREENS}. Ou seria uma tela nova? Se for, de onde você abriria ela?` },
    { key: 'fluxo', section: 'Como deve funcionar', question: 'Me conte, passo a passo, como você usaria: o que você toca, o que aparece na tela e o que acontece no fim.' },
    { key: 'manter', section: 'O que não pode mudar', question: 'Tem algo que hoje funciona bem e que não pode mudar por causa disso?' },
    { key: 'aceite', section: 'Como saber que ficou bom', question: 'Como você saberia que ficou do jeito certo? O que precisa acontecer para você dizer "era isso"?' },
    { key: 'prioridade', section: 'Frequência e importância', question: 'Com que frequência você usaria? E quão importante é para você: ajuda um pouco, ajuda muito ou é essencial?', short: true },
  ],
  problema: [
    { key: 'objetivo', section: 'O que a pessoa tentava fazer', question: 'O que você estava tentando fazer quando isso aconteceu?' },
    { key: 'passos', section: 'Passo a passo para acontecer de novo', question: 'Me conte o passo a passo até o problema aparecer: em qual tela você estava, o que você tocou e em que ordem.' },
    { key: 'esperado', section: 'O que era esperado e o que aconteceu', question: 'O que você esperava que acontecesse, e o que aconteceu de fato? Apareceu alguma mensagem na tela? Se apareceu, o que ela dizia?' },
    { key: 'frequencia', section: 'Frequência', question: 'Acontece sempre que você tenta, ou só de vez em quando? Já aconteceu em outro aparelho?', short: true },
    { key: 'impacto', section: 'Impacto', question: 'Isso te impede de usar alguma parte do app, ou dá para contornar? Se dá, como você tem feito?' },
  ],
};

/** Começo fixo da pergunta de detalhe (quando a resposta veio curta demais). */
const MORE = 'Pode detalhar um pouco mais?';

/** Respostas da pessoa por ponto da entrevista, seguindo a ordem das perguntas da IA. */
function answers(input: InterviewInput) {
  const slots = SLOTS[input.kind];
  const out = new Map<string, string[]>();
  let current = -1;
  for (let i = 0; i < input.turns.length; i++) {
    const t = input.turns[i]!;
    if (t.role === 'ia') {
      // A pergunta de detalhe repete a do ponto: continua no mesmo ponto.
      current = slots.findIndex(s => t.text.includes(s.question));
      continue;
    }
    if (current >= 0) out.set(slots[current]!.key, [...(out.get(slots[current]!.key) ?? []), t.text]);
  }
  return out;
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/**
 * PRD (documento de requisitos) do pedido, montado com a conversa: é o que o admin copia para
 * o Claude Code. Pontos que ficaram sem resposta viram "Perguntas em aberto".
 */
export function buildPrd(input: InterviewInput) {
  const slots = SLOTS[input.kind];
  const got = answers(input);
  const first = input.turns.find(t => t.role === 'pessoa')?.text ?? '';
  const ctx = input.context;
  const lines = [`# PRD: ${input.title}`, '', `**Tipo:** ${FEEDBACK_KIND_LABEL[input.kind]}`, '', '## Descrição da pessoa', first];
  for (const s of slots) {
    const a = got.get(s.key);
    if (a?.length) lines.push('', `## ${s.section}`, a.join('\n'));
  }
  if (input.kind === 'melhoria') {
    const aceite = got.get('aceite');
    lines.push('', '## Critérios de aceite (rascunho)');
    if (aceite?.length) lines.push(`- ${aceite.join(' ')}`);
    lines.push('- O que já funciona hoje continua funcionando (ver "O que não pode mudar").', '- Textos em português do Brasil, no tom do app, funcionando no celular e no computador.');
  } else {
    lines.push('', '## Critérios de aceite (rascunho)', '- Seguindo o passo a passo acima, o problema não acontece mais.', '- Nada do que funcionava antes deixa de funcionar.');
  }
  // Conversa feita pela IA de verdade (perguntas com outras palavras) e PRD montado aqui
  // porque ela falhou no fim: leva as perguntas e respostas, para nada se perder.
  const replies = input.turns.filter(t => t.role === 'pessoa').length;
  if (!got.size && replies > 1) {
    lines.push('', '## Conversa');
    for (let i = 0; i < input.turns.length; i++) {
      const t = input.turns[i]!;
      const a = input.turns[i + 1];
      if (t.role === 'ia' && a?.role === 'pessoa') lines.push(`- **${t.text.split('\n\n').at(-1)}** ${a.text}`);
    }
  }
  if (ctx) lines.push('', techSection(ctx));
  const open = got.size || replies <= 1 ? slots.filter(s => !got.get(s.key)?.length) : [];
  if (open.length) lines.push('', '## Perguntas em aberto', ...open.map(s => `- ${s.question}`));
  return lines.join('\n');
}

/** Seção do PRD com o que o app guardou sozinho (o app sempre acrescenta, mesmo no PRD da IA). */
export function techSection(ctx: FeedbackContext) {
  return [
    '## Informações técnicas (guardadas pelo app)',
    `- Tela antes de abrir o pedido: ${ctx.screen ?? 'não informada'}`,
    `- Aparelho: ${ctx.device ?? '?'} · ${ctx.browser ?? '?'}`,
    `- Versão do app: ${ctx.version ?? '?'}`,
    `- Quando: ${ctx.at ?? '?'}${ctx.timezone ? ` (${ctx.timezone})` : ''}`,
  ].join('\n');
}

/**
 * Entrevista simulada (AI_MODE=mock): passa por todos os pontos do tipo, um por vez; se a
 * resposta vier curta demais, pede detalhe uma vez. No fim, fecha com o PRD.
 * A IA de verdade (etapa 2) segue os mesmos pontos, mas escolhe as palavras e aprofunda.
 */
export class MockInterviewer implements Interviewer {
  async next(input: InterviewInput): Promise<InterviewReply> {
    const slots = SLOTS[input.kind];
    const iaTurns = input.turns.filter(t => t.role === 'ia');
    if (!iaTurns.length) {
      const intro =
        input.kind === 'problema'
          ? 'Obrigado por avisar! Vou te fazer algumas perguntas para a gente conseguir achar e corrigir o problema.'
          : 'Boa ideia! Vou te fazer algumas perguntas para transformar isso num pedido bem claro para a equipe.';
      return { reply: `${intro}\n\n${slots[0]!.question}`, prd: '' };
    }
    const last = iaTurns.at(-1)!;
    const lastAnswer = input.turns.at(-1)?.role === 'pessoa' ? input.turns.at(-1)!.text : '';
    // A pergunta de detalhe repete a pergunta do ponto, então os dois casos se acham igual.
    const idx = slots.findIndex(s => last.text.includes(s.question));
    const slot = slots[idx];
    // Resposta curta demais (e o ponto pede explicação): pede detalhe uma vez só.
    if (slot && !slot.short && !last.text.includes(MORE) && words(lastAnswer) < 4) {
      return { reply: `${MORE} ${slot.question}`, prd: '' };
    }
    const answered = answers(input);
    const nextSlot = slots.find(s => !answered.get(s.key)?.length);
    if (nextSlot && iaTurns.length < FEEDBACK_LIMITS.questions) return { reply: nextSlot.question, prd: '' };
    return {
      reply: 'Entendi tudo, obrigado! Montei o pedido com o que você contou. Toque em "Enviar pedido" para mandar aos administradores, e você recebe um aviso a cada passo.',
      prd: buildPrd(input),
    };
  }

  async prd(input: InterviewInput) {
    return buildPrd(input);
  }
}
