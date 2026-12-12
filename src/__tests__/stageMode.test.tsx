import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { StageModeModal } from '../components/StageModeModal';

vi.mock('../services/storage', () => ({ storage: { getIntegrantes: () => [] } }));
vi.mock('../components/ThemeToggle', () => ({ ThemeToggle: () => null }));

const culto = { ID: 'c1', Data: '2026-12-13T18:30', Nome_Evento: 'Culto', Status: 'Em Preparação' } as any;
const musicas = ['Primeira', 'Segunda', 'Terceira'].map((Nome, i) => ({ ID: `m${i}`, Nome, Artista: 'x', Categoria: 'y' }));
const versoes = musicas.map((m, i) => ({ ID: `v${i}`, ID_Musica: m.ID, Nome_Versao: 'p', Tom: 'E', Letra: `letra ${i}` })) as any;
const rep = (ordem: number[]) => ordem.map((i, pos) => ({ ID: `r${i}`, ID_Culto: 'c1', ID_Versao: `v${i}`, Ordem: pos + 1 }));
const tela = (ordem: number[], onClose = () => {}) => (
  <StageModeModal culto={culto} repertorio={rep(ordem)} versoes={versoes} musicas={musicas} notas={[]} onClose={onClose} />
);
const atual = () => screen.getByRole('heading', { level: 2 }).textContent;
const avancar = () => fireEvent.keyDown(window, { key: 'ArrowRight' });

afterEach(cleanup);

describe('Modo Palco', () => {
  it('mantém a música atual quando outro aparelho reordena o repertório', () => {
    const { rerender } = render(tela([0, 1, 2]));
    avancar();
    expect(atual()).toBe('Segunda');
    rerender(tela([2, 0, 1]));
    expect(atual()).toBe('Segunda');
  });

  it('não vai para a tela vazia quando a música atual é removida no fim da lista', () => {
    const { rerender } = render(tela([0, 1]));
    avancar();
    rerender(tela([0]));
    expect(atual()).toBe('Primeira');
  });

  it('o botão voltar do celular fecha o palco', async () => {
    const onClose = vi.fn();
    render(tela([0, 1], onClose));
    window.history.back();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});
