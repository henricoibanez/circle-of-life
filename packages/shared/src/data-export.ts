/**
 * "Baixar meus dados" (LGPD, direito de acesso e portabilidade; item D1 da varredura,
 * decisão do dono de 08/12/2026): a API junta tudo da pessoa em abas e o site monta
 * uma planilha Excel com elas. As regras (o que entra, em que ordem) ficam na API.
 */

/** Valor de uma célula. Datas vão como texto ISO e viram data de verdade no Excel. */
export type ExportCell = string | number | boolean | null;

export type ExportColumnType = 'text' | 'long' | 'number' | 'date' | 'datetime' | 'link';

export type ExportColumn = {
  title: string;
  /** Largura em caracteres. */
  width: number;
  /** text = texto curto; long = texto longo (quebra linha); date = só o dia; datetime = dia e hora; link = endereço. */
  type?: ExportColumnType;
};

export type ExportSheet = {
  /** Nome da aba (até 31 caracteres, regra do Excel). */
  name: string;
  /** Uma linha explicando a aba, mostrada em "Sobre este arquivo". */
  about: string;
  columns: ExportColumn[];
  rows: ExportCell[][];
};

export type DataExportDto = {
  generatedAt: string;
  name: string;
  /** Por quantos dias os links das fotos e arquivos funcionam. */
  linkDays: number;
  sheets: ExportSheet[];
};
