import { Culto, Integrante, RepertorioItem, Versao, Musica } from '../types';
import { formatKeyDisplay } from './chordTransposer';

export const funcoesDe = (i: Integrante): string[] =>
  String(i.Funcao || '').split(',').map((f) => f.trim()).filter(Boolean);

/** Dia do culto em AAAA-MM-DD (o campo guarda data e hora locais). */
export const diaDoCulto = (culto: Culto): string => (culto.Data || '').slice(0, 10);

export const naoPode = (i: Integrante, culto: Culto): boolean =>
  !!diaDoCulto(culto) && !!i.Indisponivel?.includes(diaDoCulto(culto));

/** Escalados do culto, já sem quem foi removido da equipe. */
export function escalados(culto: Culto, integrantes: Integrante[]) {
  return (culto.Escala || []).flatMap((e) => {
    const integrante = integrantes.find((i) => i.ID === e.integranteId);
    return integrante ? [{ integrante, funcao: e.funcao }] : [];
  });
}

const simples = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

/** O ministro do repertório é texto livre: vale o nome completo ou só o primeiro. */
export const ehOMinistro = (i: Integrante, dirigente?: string): boolean =>
  !!dirigente && [simples(i.Nome), simples(i.Nome).split(' ')[0]].includes(simples(dirigente));

/** Tom que a pessoa cantou por último em cada música, em ordem de nome. */
export function tonsDoIntegrante(
  integrante: Integrante,
  cultos: Culto[],
  repertorio: RepertorioItem[],
  versoes: Versao[],
  musicas: Musica[]
): { musica: string; tom: string }[] {
  const porMusica = new Map<string, string>();
  // do mais antigo para o mais novo: o último tom vence
  [...cultos]
    .filter((c) => c.Status !== 'Cancelado')
    .sort((a, b) => (a.Data || '').localeCompare(b.Data || ''))
    .forEach((culto) => {
      repertorio
        .filter((r) => r.ID_Culto === culto.ID && ehOMinistro(integrante, r.Dirigente))
        .forEach((r) => {
          const versao = versoes.find((v) => v.ID === r.ID_Versao);
          const musica = musicas.find((m) => m.ID === versao?.ID_Musica);
          if (versao && musica) porMusica.set(musica.Nome, formatKeyDisplay(r.Tom_Culto || versao.Tom, versao.Modo));
        });
    });
  return [...porMusica].map(([musica, tom]) => ({ musica, tom })).sort((a, b) => a.musica.localeCompare(b.musica, 'pt-BR'));
}
