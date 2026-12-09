'use client';

import type { DataExportDto, ExportCell, ExportColumn } from '@circle/shared';
import { api } from './api';

/** Verde fixo da marca (o mesmo do logo), para o cabeçalho das abas. */
const BRAND = '#5e873c';
const HEADER = { fontWeight: 'bold' as const, textColor: '#ffffff', backgroundColor: BRAND, alignVertical: 'center' as const, height: 22 };

const two = (n: number) => String(n).padStart(2, '0');

/**
 * Data ISO → data do Excel. O Excel não tem fuso: a hora é mostrada como está,
 * então ajustamos para o horário do aparelho. Dia puro ("2026-12-08") fica como está.
 */
function toExcelDate(v: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(`${v}T00:00:00Z`);
  const d = new Date(v);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
}

function cell(v: ExportCell, c: ExportColumn) {
  if (v === null || v === '') return null;
  const base = { alignVertical: 'top' as const };
  if ((c.type === 'date' || c.type === 'datetime') && typeof v === 'string' && !Number.isNaN(Date.parse(v.length === 10 ? `${v}T00:00:00Z` : v)))
    return { ...base, value: toExcelDate(v), type: Date, format: c.type === 'date' ? 'dd/mm/yyyy' : 'dd/mm/yyyy hh:mm' };
  if (typeof v === 'number') return { ...base, value: v, type: Number };
  if (typeof v === 'boolean') return { ...base, value: v ? 'Sim' : 'Não' };
  return { ...base, value: v, wrap: c.type === 'long', textColor: c.type === 'link' ? '#1d4ed8' : undefined };
}

/**
 * "Baixar meus dados": pede tudo à API e monta uma planilha Excel, uma aba por assunto,
 * com uma aba "Sobre este arquivo" na frente (decisão do dono de 08/12/2026).
 */
export async function downloadMyData() {
  const data = await api<DataExportDto>('/me/export');
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const when = new Date(data.generatedAt);
  const stamp = `${two(when.getDate())}/${two(when.getMonth() + 1)}/${when.getFullYear()} às ${two(when.getHours())}:${two(when.getMinutes())}`;

  const about = {
    sheet: 'Sobre este arquivo',
    columns: [{ width: 30 }, { width: 90 }],
    data: [
      [{ value: 'Circle of Life · Meus dados', fontWeight: 'bold' as const, fontSize: 16, textColor: BRAND, height: 28 }, null],
      [{ value: `${data.name}, gerado em ${stamp}.` }, null],
      [null, null],
      [{ value: 'O que é', fontWeight: 'bold' as const }, { value: 'Uma cópia de tudo o que você criou no app e do que o app guarda sobre você, como garante a LGPD (Lei Geral de Proteção de Dados).', wrap: true }],
      [
        { value: 'Fotos e arquivos', fontWeight: 'bold' as const },
        { value: `Os links das fotos, vídeos e documentos funcionam por ${data.linkDays} dias. Para baixar depois disso, gere este arquivo de novo no Perfil.`, wrap: true },
      ],
      [{ value: 'Seus direitos', fontWeight: 'bold' as const }, { value: 'Para corrigir algo, use o próprio app. Para apagar tudo, use "Excluir minha conta" no Perfil. Mais detalhes na política de privacidade.', wrap: true }],
      [null, null],
      [{ value: 'Aba', ...HEADER }, { value: 'O que tem', ...HEADER }],
      ...data.sheets.map(s => [{ value: s.name, fontWeight: 'bold' as const }, { value: `${s.about} (${s.rows.length.toLocaleString('pt-BR')} ${s.rows.length === 1 ? 'linha' : 'linhas'})`, wrap: true }]),
    ],
  };

  const sheets = data.sheets.map(s => ({
    sheet: s.name,
    columns: s.columns.map(c => ({ width: c.width })),
    stickyRowsCount: 1,
    data: [
      s.columns.map(c => ({ value: c.title, ...HEADER })),
      ...(s.rows.length ? s.rows.map(r => s.columns.map((c, i) => cell(r[i] ?? null, c))) : [[{ value: 'Nada por aqui ainda.', textColor: '#6b7280' }]]),
    ],
  }));

  await writeXlsxFile([about, ...sheets], { fontFamily: 'Calibri', fontSize: 11 }).toFile(
    `meus-dados-circle-of-life-${two(when.getDate())}-${two(when.getMonth() + 1)}-${when.getFullYear()}.xlsx`,
  );
}
