import { Arquivo, Culto, Integrante, Musica, RepertorioItem, Versao } from '../types';
import { formatKeyDisplay } from './chordTransposer';
import { escalados, naoPode } from './escala';

/** Texto do repertório de um culto, no formato que o WhatsApp entende (*negrito*). */
export function mensagemSetlist(
  culto: Culto,
  repertorio: RepertorioItem[],
  versoes: Versao[],
  musicas: Musica[],
  arquivos: Arquivo[],
  integrantes: Integrante[] = []
): string {
  const data = new Date(culto.Data);
  const quando = isNaN(data.getTime())
    ? ''
    : data.toLocaleString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  const linhas = [`*${culto.Nome_Evento}*`];
  if (quando) linhas.push(quando);
  if (culto.Observacoes) linhas.push('', culto.Observacoes);

  const escala = escalados(culto, integrantes);
  if (escala.length) linhas.push('', '*Escala*', ...escala.map((e) => `${e.funcao}: ${e.integrante.Nome}${naoPode(e.integrante, culto) ? ' (não pode)' : ''}`));

  repertorio
    .filter((r) => r.ID_Culto === culto.ID)
    .sort((a, b) => a.Ordem - b.Ordem)
    .forEach((item, i) => {
      const versao = versoes.find((v) => v.ID === item.ID_Versao);
      const musica = musicas.find((m) => m.ID === versao?.ID_Musica);
      if (!versao || !musica) return;
      const tom = formatKeyDisplay(item.Tom_Culto || versao.Tom, versao.Modo);
      const ministro = item.Dirigente ? ` (${item.Dirigente})` : '';
      linhas.push('', `${i + 1}. ${musica.Nome} | Tom ${tom}${ministro}`);
      const links = arquivos.filter((a) => a.ID_Versao === versao.ID);
      const link = links.find((a) => a.Tipo === 'Youtube') ?? links.find((a) => a.Tipo === 'Spotify');
      if (link) linhas.push(link.URL);
    });

  return linhas.join('\n');
}
