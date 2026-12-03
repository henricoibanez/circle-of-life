import { FEEDBACK_LIMITS } from '@circle/shared';
import { Logger } from '@nestjs/common';
import { z } from 'zod';
import type { AflProvider } from '../analysis/afl-provider';
import { type InterviewInput, type Interviewer, type InterviewReply, SCREENS, SLOTS, techSection } from './interviewer';

/** Tempo máximo de cada resposta do agente (a pessoa está esperando na conversa). */
const REPLY_MS = 40_000;

/** Formato da resposta do agente (descrito nas instruções dele: docs/agente-melhorias.md). */
const replySchema = z.object({
  resposta: z.string().trim().min(1),
  pronto: z.boolean(),
  prd: z.string().trim().default(''),
});

/** Resposta fora do formato combinado: quem chama cai para a entrevista simulada. */
export class InterviewFormatError extends Error {}

/** Lê o JSON da resposta (tolerando um bloco de código em volta) e confere o formato. */
export function parseInterviewReply(reply: string) {
  const start = reply.indexOf('{');
  const end = reply.lastIndexOf('}');
  let parsed: unknown;
  try {
    parsed = JSON.parse(reply.slice(start, end + 1));
  } catch {
    throw new InterviewFormatError('resposta sem JSON');
  }
  const r = replySchema.safeParse(parsed);
  if (!r.success) throw new InterviewFormatError('JSON fora do formato');
  if (r.data.pronto && !r.data.prd) throw new InterviewFormatError('pronto sem PRD');
  return r.data;
}

/** O PRD do agente, sempre com a seção técnica que o app guardou (o agente não precisa escrevê-la). */
function withTech(prd: string, input: InterviewInput) {
  if (!input.context || prd.includes('## Informações técnicas')) return prd;
  const open = prd.indexOf('\n## Perguntas em aberto');
  const tech = `\n\n${techSection(input.context)}`;
  return open >= 0 ? `${prd.slice(0, open)}${tech}\n${prd.slice(open)}` : `${prd}${tech}`;
}

/**
 * Entrevista pelo agente "Circle of Life — Melhorias" no Agents for Life (AI_MODE=afl com
 * AFL_FEEDBACK_AGENT_ID). O agente não vê o código: recebe só o pedido, a conversa (já
 * anonimizada), o contexto técnico e os pontos que o PRD precisa cobrir.
 */
export class AflInterviewer implements Interviewer {
  constructor(
    private readonly afl: AflProvider,
    private readonly agentId: string,
  ) {}

  private message(input: InterviewInput, close: boolean) {
    const asked = input.turns.filter(t => t.role === 'ia').length;
    const payload = {
      tipo: input.kind,
      titulo: input.title,
      contexto_tecnico: input.context ?? null,
      telas_do_app: SCREENS,
      pontos_do_prd: SLOTS[input.kind].map(s => ({ ponto: s.section, pergunta_guia: s.question })),
      perguntas_feitas: asked,
      limite_de_perguntas: FEEDBACK_LIMITS.questions,
      // true = não pergunte mais: feche o PRD com o que tem (o que faltar vira "Perguntas em aberto").
      fechar: close || asked >= FEEDBACK_LIMITS.questions,
      conversa: input.turns.map(t => ({ quem: t.role === 'pessoa' ? 'pessoa' : 'assistente', texto: t.text })),
    };
    // "<" vira \u003c (o JSON continua igual): nenhum texto da pessoa consegue fechar o bloco.
    return `<pedido>\n${JSON.stringify(payload).replace(/</g, '\\u003c')}\n</pedido>`;
  }

  async next(input: InterviewInput): Promise<InterviewReply> {
    const r = parseInterviewReply(await this.afl.ask(this.message(input, false), this.agentId, REPLY_MS));
    return { reply: r.resposta, prd: r.pronto ? withTech(r.prd, input) : '' };
  }

  async prd(input: InterviewInput) {
    const r = parseInterviewReply(await this.afl.ask(this.message(input, true), this.agentId, REPLY_MS));
    if (!r.prd) throw new InterviewFormatError('fechamento sem PRD');
    return withTech(r.prd, input);
  }
}

/**
 * Usa o agente e, se ele falhar (fora do ar, demorou, formato errado), segue com a entrevista
 * simulada: a conversa nunca trava e o pedido sempre chega aos admins com um PRD.
 */
export class FallbackInterviewer implements Interviewer {
  private readonly log = new Logger('Melhorias');

  constructor(
    private readonly primary: Interviewer,
    private readonly backup: Interviewer,
  ) {}

  async next(input: InterviewInput) {
    try {
      return await this.primary.next(input);
    } catch (e) {
      this.log.warn(`A IA da entrevista falhou; seguindo com a simulada (${e instanceof Error ? e.message : 'erro'}).`);
      return this.backup.next(input);
    }
  }

  async prd(input: InterviewInput) {
    try {
      return await this.primary.prd(input);
    } catch (e) {
      this.log.warn(`A IA não montou o PRD; usando o PRD simulado (${e instanceof Error ? e.message : 'erro'}).`);
      return this.backup.prd(input);
    }
  }
}
