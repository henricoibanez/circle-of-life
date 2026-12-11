import { z } from 'zod';

/** "true"/"false" vindos do .env viram booleanos de verdade. */
const bool = z.enum(['true', 'false']).transform(v => v === 'true');

/**
 * Todas as variáveis de ambiente que a API usa. Se faltar alguma ou o
 * formato estiver errado, a API não inicia e mostra o que corrigir.
 * Ao criar uma variável nova, acrescente aqui e nos .env.example.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  API_PORT: z.coerce.number().int().nonnegative().default(4000),
  WEB_URL: z.url(),

  DATABASE_URL: z.string().startsWith('postgres', 'deve começar com postgresql://'),
  /** Máximo de conexões abertas com o banco por instância da API (na Vercel, use um número baixo, ex.: 3). */
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),
  /** Segredo que a Vercel manda ao chamar as tarefas diárias (/api/cron/daily). Vazio = rota desligada. */
  CRON_SECRET: z.string().optional().default(''),

  S3_ENDPOINT: z.url(),
  S3_PUBLIC_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  /**
   * Chave de acesso ao storage. Vazias = usa a credencial do próprio ambiente (na AWS, a permissão
   * da task no ECS), sem chave guardada em lugar nenhum. Preencha as duas, ou nenhuma.
   */
  S3_ACCESS_KEY_ID: z.string().optional().default(''),
  S3_SECRET_ACCESS_KEY: z.string().optional().default(''),
  S3_FORCE_PATH_STYLE: bool.default(true),
  S3_CREATE_BUCKET: bool.default(false),
  S3_CORS_ORIGINS: z.string().transform(v => v.split(',').map(s => s.trim()).filter(Boolean)),

  /** Servidor de e-mail. Vazio = envio de e-mails desligado (convites continuam valendo pelo login com Google). */
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().optional().default(''),

  // ---------- Login e sessão ----------
  /** Segredo que assina o cookie de sessão (JWT). Pelo menos 32 caracteres. */
  JWT_SECRET: z.string().min(32, 'precisa ter pelo menos 32 caracteres'),
  /** Quantos dias a sessão dura sem precisar entrar de novo. */
  SESSION_DAYS: z.coerce.number().int().positive().default(30),
  /** Domínio do cookie (só em produção, se site e API estiverem em subdomínios). */
  COOKIE_DOMAIN: z.string().optional(),
  /** "invite": só entra quem foi convidado. "open": qualquer conta Google (futuro). */
  SIGNUP_MODE: z.enum(['invite', 'open']).default('invite'),
  /** E-mails (separados por vírgula) que entram sem convite e viram administradores. Use para o primeiro acesso em produção. */
  ADMIN_EMAILS: z
    .string()
    .optional()
    .default('')
    .transform(v => v.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)),
  /** Validade do convite em dias. */
  INVITE_DAYS: z.coerce.number().int().positive().default(7),
  /** Credenciais do login com Google. Sem elas, o botão do Google fica desativado. */
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  /** Credenciais do login com Microsoft (Microsoft Entra). Sem elas, o botão da Microsoft fica desativado. */
  // trim: espaço ou quebra de linha colados junto com o valor fazem a Microsoft recusar.
  MICROSOFT_CLIENT_ID: z.string().trim().optional().default(''),
  MICROSOFT_CLIENT_SECRET: z.string().trim().optional().default(''),

  // ---------- Notificações ----------
  /** Chaves do Web Push (notificações no celular). Sem elas, só o sino do app funciona. Gere com: pnpm push:keys */
  VAPID_PUBLIC_KEY: z.string().optional().default(''),
  VAPID_PRIVATE_KEY: z.string().optional().default(''),
  /** Contato do responsável pelo app, exigido pelo Web Push (ex.: mailto:voce@exemplo.com). */
  VAPID_SUBJECT: z.string().optional().default('mailto:nao-responda@circleoflife.local'),
  /** A partir de que hora (no fuso da pessoa) o aviso de tarefas atrasadas é enviado. */
  OVERDUE_HOUR: z.coerce.number().int().min(0).max(23).default(8),

  // ---------- Análise inteligente (IA) ----------
  /** mock: relatório montado com os dados da pessoa, sem chamar nada externo. afl: agente do Agents for Life. */
  AI_MODE: z.enum(['mock', 'afl']).default('mock'),
  /** Endereço do hub MCP do Agents for Life (só com AI_MODE=afl). */
  AFL_API_URL: z.string().optional().default(''),
  /** Chave de API do Agents for Life (Perfil > API Keys), de preferência só com permissão de conversar com agentes. */
  AFL_API_KEY: z.string().optional().default(''),
  /** Id do agente "Circle of Life — Me analise" no Agents for Life. */
  AFL_AGENT_ID: z.string().optional().default(''),
  /**
   * Id do agente "Circle of Life — Melhorias" no Agents for Life (entrevista de Melhorias e problemas;
   * instruções em docs/agente-melhorias.md). Vazio = entrevista simulada, mesmo com AI_MODE=afl.
   */
  AFL_FEEDBACK_AGENT_ID: z.string().optional().default(''),
  /**
   * Quem usa Melhorias e problemas: "admins" (fase de teste; decisão do dono de 02/12/2026) ou "todos".
   * Muda sem mexer no código: é só trocar a variável e publicar de novo.
   */
  MELHORIAS_PARA: z.enum(['admins', 'todos']).default('admins'),
  /**
   * Quem vê a tela "Antes de continuar" (termos e privacidade) e o consentimento do "Me analise":
   * "todos" (padrão: liberado para todos em 08/12/2026, decisão do dono) ou "admins" (volta à fase de teste).
   */
  LGPD_PARA: z.enum(['admins', 'todos']).default('todos'),
  /** Dias entre duas análises da mesma pessoa (0 = sem limite). */
  AI_INTERVAL_DAYS: z.coerce.number().int().nonnegative().default(30),
});

export type Env = z.infer<typeof envSchema>;

/** Valor de exemplo do .env.example: nunca pode ser usado em produção. */
const EXAMPLE_JWT_SECRET = 'troque-este-segredo-local-por-um-texto-bem-longo-123';

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema
    .refine(env => env.NODE_ENV !== 'production' || env.JWT_SECRET !== EXAMPLE_JWT_SECRET, {
      path: ['JWT_SECRET'],
      message: 'em produção, troque o valor de exemplo por um segredo aleatório',
    })
    .refine(env => Boolean(env.S3_ACCESS_KEY_ID) === Boolean(env.S3_SECRET_ACCESS_KEY), {
      path: ['S3_SECRET_ACCESS_KEY'],
      message: 'preencha S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY juntas (ou deixe as duas vazias na AWS)',
    })
    .refine(env => env.AI_MODE !== 'afl' || (env.AFL_API_URL && env.AFL_API_KEY && env.AFL_AGENT_ID), {
      path: ['AFL_API_KEY'],
      message: 'com AI_MODE=afl, preencha AFL_API_URL, AFL_API_KEY e AFL_AGENT_ID',
    })
    .safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues.map(i => `  • ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Variáveis de ambiente inválidas ou ausentes:\n${problems}\nConfira o arquivo .env (modelo em .env.example).`);
  }
  return result.data;
}

/** Termos, privacidade e consentimento do "Me analise" valem para esta pessoa? (fase de teste: LGPD_PARA=admins). */
export function lgpdOn(config: { get(key: 'LGPD_PARA'): string | undefined }, user: { role: string }) {
  return config.get('LGPD_PARA') === 'todos' || user.role === 'admin';
}

/**
 * Este uso da IA precisa do "Concordo" da pessoa? Só quando os dados vão para a IA externa
 * (Agents for Life) e a LGPD vale para ela. Sem o aceite, o Me analise e o Melhorias e problemas
 * ficam travados (decisão do dono de 08/12/2026).
 */
export function aiConsentNeeded(
  config: { get(key: 'LGPD_PARA' | 'AI_MODE' | 'AFL_FEEDBACK_AGENT_ID'): string | undefined },
  user: { role: string },
  use: 'analise' | 'melhorias',
) {
  if (!lgpdOn(config, user) || config.get('AI_MODE') !== 'afl') return false;
  return use === 'analise' || !!config.get('AFL_FEEDBACK_AGENT_ID');
}
