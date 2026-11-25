/**
 * pnpm monitor
 *
 * Mostra, num relatório só, como está o app publicado (Vercel + Supabase):
 * pessoas, uso, tamanho do banco e dos arquivos, conexões e o quanto falta para
 * cada limite do plano grátis. Só LÊ o banco; não muda nada.
 *
 * De onde vem a conexão: a linha DATABASE_URL do arquivo .local/vercel-api.env
 * (ou outro arquivo: pnpm monitor -- --env caminho/do/arquivo).
 * Usa o psql baixado em .local/pgtools (ferramentas do PostgreSQL 17).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');

// Limites do plano grátis (confira se o plano mudar). Fonte: páginas de preços do Supabase, Vercel e Google.
const LIMITES = {
  bancoMB: 500, // Supabase Free: tamanho do banco
  arquivosMB: 1024, // Supabase Free: Storage (1 GB)
  conexoesApp: 15, // Supabase Free (Nano): conexões do pooler em "Session mode" (pool size)
  conexoesBanco: 60, // Supabase Free (Nano): conexões diretas no Postgres
  emailsDia: 500, // Gmail: e-mails por dia
};

const envArg = process.argv.indexOf('--env');
const envFile = envArg > 0 ? resolve(process.argv[envArg + 1]) : join(ROOT, '.local', 'vercel-api.env');
if (!existsSync(envFile)) sair(`Não achei ${envFile}. Ele precisa ter a linha DATABASE_URL=... do Supabase.`);
const url = readFileSync(envFile, 'utf8').match(/^DATABASE_URL=(.+)$/m)?.[1]?.trim();
if (!url) sair(`O arquivo ${envFile} não tem a linha DATABASE_URL=...`);

const psql = join(ROOT, '.local', 'pgtools', 'pgsql', 'bin', process.platform === 'win32' ? 'psql.exe' : 'psql');
if (!existsSync(psql)) sair('Não achei o psql em .local/pgtools. Peça ao Claude para baixar as ferramentas do PostgreSQL 17.');

const SQL = `
with
dia as (select (now() at time zone 'America/Sao_Paulo')::date hoje)
select json_build_object(
  'pessoas', (select count(*) from users where not "isTestUser"),
  'novas7', (select count(*) from users where not "isTestUser" and "createdAt" > now() - interval '7 days'),
  'naJornada', (select count(*) from users where journey and "journeyFinishedAt" is null and not "isTestUser"),
  'ativasHoje', (select count(*) from user_login_days, dia where day::date = hoje),
  'ativas7', (select count(distinct "userId") from user_login_days, dia where day::date > hoje - 7),
  'convitesPendentes', (select count(*) from invites where "acceptedAt" is null and "expiresAt" > now()),
  'tarefas', (select count(*) from tasks),
  'prontas', (select count(*) from tasks where status::text = 'done'),
  'prontasHoje', (select count(*) from tasks, dia where status::text = 'done' and ("doneAt" at time zone 'America/Sao_Paulo')::date = hoje),
  'prontas7', (select count(*) from tasks where status::text = 'done' and "doneAt" > now() - interval '7 days'),
  'posts', (select count(*) from posts),
  'storiesNoAr', (select count(*) from stories where "expiresAt" > now()),
  'analisesMes', (select count(*) from analysis_reports where "createdAt" > date_trunc('month', now())),
  'emailsHoje', (select count(*) from email_codes, dia where ("createdAt" at time zone 'America/Sao_Paulo')::date = hoje)
              + (select count(*) from invites, dia where ("createdAt" at time zone 'America/Sao_Paulo')::date = hoje),
  'bancoBytes', pg_database_size(current_database()),
  'arquivos', (select count(*) from storage.objects),
  'arquivosBytes', (select coalesce(sum((metadata->>'size')::bigint), 0) from storage.objects),
  'conexoesApp', (select count(*) from pg_stat_activity where application_name = 'Supavisor' and usename = current_user),
  'conexoesAppAtivas', (select count(*) from pg_stat_activity where application_name = 'Supavisor' and usename = current_user and state = 'active'),
  'conexoesBanco', (select count(*) from pg_stat_activity where backend_type = 'client backend'),
  'maiores', (select json_agg(t) from (select relname nome, pg_total_relation_size(relid) bytes from pg_statio_user_tables
              where schemaname = 'public' order by 2 desc limit 5) t)
)`;

const r = spawnSync(psql, [url!, '-At', '-v', 'ON_ERROR_STOP=1', '-c', SQL], {
  encoding: 'utf8',
  env: { ...process.env, PGCLIENTENCODING: 'UTF8', PGCONNECT_TIMEOUT: '20' },
});
if (r.status !== 0) sair(`Não consegui ler o banco:\n${(r.stderr || r.error?.message || '').replace(url!, '(conexão)')}`);
const d = JSON.parse(r.stdout.trim());

const n = (x: number) => x.toLocaleString('pt-BR');
const mb = (b: number) => (b / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
function barra(usado: number, limite: number, rotulo: string, unidade = '') {
  const pct = Math.min(100, (usado / limite) * 100);
  const cheio = Math.round(pct / 5);
  const sinal = pct >= 90 ? '🔴' : pct >= 70 ? '🟡' : '🟢';
  const pctTxt = pct.toLocaleString('pt-BR', { maximumFractionDigits: pct < 1 ? 1 : 0 });
  console.log(`  ${sinal} ${rotulo.padEnd(24)} [${'█'.repeat(cheio)}${'·'.repeat(20 - cheio)}] ${pctTxt}%  (${usado.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}${unidade} de ${n(limite)}${unidade})`);
  return pct;
}

const agora = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
console.log(`\nCircle of Life — monitor (${agora})\n`);

console.log('Pessoas');
console.log(`  ${n(d.pessoas)} contas (${n(d.novas7)} novas nos últimos 7 dias, ${n(d.naJornada)} ainda na Jornada)`);
console.log(`  ${n(d.ativasHoje)} abriram o app hoje · ${n(d.ativas7)} nos últimos 7 dias`);
console.log(`  ${n(d.convitesPendentes)} convites esperando a pessoa entrar\n`);

console.log('Uso');
console.log(`  ${n(d.tarefas)} tarefas, ${n(d.prontas)} prontas (${n(d.prontasHoje)} hoje, ${n(d.prontas7)} em 7 dias)`);
console.log(`  ${n(d.posts)} posts · ${n(d.storiesNoAr)} stories no ar · ${n(d.analisesMes)} análises inteligentes neste mês\n`);

console.log('Limites do plano grátis');
const alertas: string[] = [];
if (barra(d.bancoBytes / 1024 / 1024, LIMITES.bancoMB, 'Banco de dados', ' MB') >= 70)
  alertas.push('O banco está chegando no limite de 500 MB do Supabase grátis.');
if (barra(d.arquivosBytes / 1024 / 1024, LIMITES.arquivosMB, `Arquivos (${n(d.arquivos)})`, ' MB') >= 70)
  alertas.push('Os arquivos (fotos e vídeos) estão chegando no limite de 1 GB do Supabase grátis.');
if (barra(d.conexoesApp, LIMITES.conexoesApp, 'Conexões do app') >= 70)
  alertas.push('As conexões do app estão perto do limite: com mais gente ao mesmo tempo, algumas telas podem dar erro.');
barra(d.conexoesBanco, LIMITES.conexoesBanco, 'Conexões no banco');
if (barra(d.emailsHoje, LIMITES.emailsDia, 'E-mails hoje (aprox.)') >= 70)
  alertas.push('Perto do limite de e-mails do Gmail no dia (códigos e convites podem não chegar).');
console.log(`     (${n(d.conexoesAppAtivas)} das conexões do app estão trabalhando agora; as outras estão paradas, mas reservadas)\n`);

console.log('Maiores tabelas');
for (const t of d.maiores ?? []) console.log(`  ${t.nome.padEnd(22)} ${mb(t.bytes)} MB`);

console.log('\nNão aparecem aqui (veja nos painéis): uso da Vercel (acessos e tempo de função) em vercel.com → Usage,');
console.log('e o tráfego de saída do Supabase (5 GB/mês no grátis) em supabase.com → Usage.');
console.log(alertas.length ? `\n⚠ Atenção:\n${alertas.map(a => `  • ${a}`).join('\n')}\n` : '\n✓ Tudo dentro dos limites.\n');

function sair(msg: string): never {
  console.error(msg);
  process.exit(1);
}
