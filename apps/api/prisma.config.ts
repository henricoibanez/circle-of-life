import { resolve } from 'node:path';
import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'prisma/config';

// Localmente as variáveis vêm do .env da raiz do projeto. Em produção
// elas já estão no ambiente e o arquivo não existe.
loadEnv({ path: resolve(__dirname, '../../.env'), quiet: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  // Migrations (e o Prisma Studio) usam DIRECT_URL quando existe: no Supabase, o app conversa
  // pelo pooler em "modo transação" (porta 6543), que não serve para migrations; elas vão pelo
  // "modo sessão" (porta 5432). Sem DIRECT_URL, tudo usa DATABASE_URL, como no computador local.
  datasource: {
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || '',
  },
});
