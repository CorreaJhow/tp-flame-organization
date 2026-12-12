import { Culto, RepertorioItem, Versao } from '../types';
import { formatarData, getExecucoes } from './songHistory';

export interface TomDoMinistro {
  ministro: string;
  tom: string; // como gravado, para preencher o culto
  tomFormatado: string;
  data: string;
}

/** Última vez que cada ministro cantou a música (qualquer versão), da mais recente para a mais antiga. */
export function tomPorMinistro(
  versaoId: string,
  cultos: Culto[],
  repertorio: RepertorioItem[],
  versoes: Versao[],
  agora: Date = new Date()
): TomDoMinistro[] {
  const porNome = new Map<string, TomDoMinistro>();
  for (const e of getExecucoes(versaoId, cultos, repertorio, [], versoes, agora)) {
    const ministro = repertorio.find((r) => `r:${r.ID}` === e.key)?.Dirigente?.trim();
    if (!ministro || porNome.has(ministro.toLowerCase())) continue;
    porNome.set(ministro.toLowerCase(), { ministro, tom: e.tom, tomFormatado: e.tomFormatado, data: formatarData(e.data) });
  }
  return [...porNome.values()];
}
