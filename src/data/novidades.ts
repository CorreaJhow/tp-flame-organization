/**
 * Aviso "O que mudou no app". Em cada versão nova que mereça aviso, troque o
 * `id` e os itens: quem ainda não viu aquele `id` recebe o aviso uma vez.
 */
export interface NovidadeItem {
  titulo: string;
  texto: string;
}

export const NOVIDADES: { id: string; itens: NovidadeItem[] } = {
  id: '2026-12-palco-e-offline',
  itens: [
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
