/**
 * Aviso "O que mudou no app". Em cada versão nova que mereça aviso, troque o
 * `id` e os itens: quem ainda não viu aquele `id` recebe o aviso uma vez.
 */
export interface NovidadeItem {
  titulo: string;
  texto: string;
}

export const NOVIDADES: { id: string; itens: NovidadeItem[] } = {
  id: '2026-12-escala',
  itens: [
    {
      titulo: 'Escala no app',
      texto: 'Monte quem toca no cartão do culto. No Início você vê sua função e pode avisar que não vai poder.'
    },
    {
      titulo: 'Tom de cada um e metrônomo',
      texto: 'Ao escolher o ministro, o tom dele já vem preenchido. No Modo Palco, o botão Som liga o clique no tempo da música.'
    },
    {
      titulo: 'Capotraste e pedal no Modo Palco',
      texto: 'Escolha o capo para ver as formas dos acordes. Pedal bluetooth rola a letra e passa de música.'
    },
    {
      titulo: 'Tempo da música',
      texto: 'No cadastro, "Bater o tempo" mede o BPM. No Modo Palco, toque em Tempo para ver o pulso.'
    },
    {
      titulo: 'Escolher o repertório',
      texto: 'A Biblioteca mostra o que está há mais tempo sem tocar, e ao adicionar uma música aparece quem já cantou e em que tom.'
    },
    {
      titulo: 'Setlist pro WhatsApp',
      texto: 'Em Cultos, o botão Enviar monta a mensagem com as músicas, os tons e os links.'
    },
    {
      titulo: 'Status de ensaio',
      texto: 'Marque em cada música do culto se ainda precisa ensaiar, está quase ou já está pronta.'
    },
    {
      titulo: 'Lixeira',
      texto: 'Apagou sem querer? Em Mais > Painel de Administração dá pra restaurar música, culto ou integrante.'
    },
    {
      titulo: 'Voltar não sai mais do app',
      texto: 'No Modo Palco, o botão voltar do celular fecha o palco.'
    },
    {
      titulo: 'Funciona melhor sem internet',
      texto: 'Com sinal fraco, o app abre pelo que já está salvo no aparelho.'
    },
    {
      titulo: 'Cifra no lugar certo',
      texto: 'Acordes alinhados com a letra e tons com bemol escritos como bemol.'
    },
    {
      titulo: 'Culto cancelado',
      texto: 'Agora dá para marcar um culto como Cancelado. Ele deixa de aparecer como próximo culto.'
    },
    {
      titulo: 'Aviso quando não salvar',
      texto: 'Se a nuvem recusar uma gravação, aparece um aviso na tela.'
    }
  ]
};

const STORAGE_KEY = 'tp_flame_novidades_vistas_v1';

export function novidadesPendentes(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== NOVIDADES.id;
  } catch {
    // Sem localStorage, não dá para lembrar: melhor não repetir o aviso sempre.
    return false;
  }
}

export function marcarNovidadesVistas(): void {
  try {
    localStorage.setItem(STORAGE_KEY, NOVIDADES.id);
  } catch {
    // Sem persistência neste navegador.
  }
}
