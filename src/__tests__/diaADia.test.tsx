import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { StageModeModal } from '../components/StageModeModal';
import { bpmDosToques } from '../utils/tempo';
import { tomPorMinistro } from '../utils/tomPorMinistro';

vi.mock('../services/storage', () => ({ storage: { getIntegrantes: () => [] } }));
vi.mock('../components/ThemeToggle', () => ({ ThemeToggle: () => null }));

const culto = { ID: 'c1', Data: '2026-12-13T18:30', Nome_Evento: 'Culto', Status: 'Em Preparação' } as any;
const musicas = [{ ID: 'm0', Nome: 'Primeira' }, { ID: 'm1', Nome: 'Segunda' }] as any;
const versoes = [
  { ID: 'v0', ID_Musica: 'm0', Tom: 'A', Letra: 'A    E\nletra', BPM: 80 },
  { ID: 'v1', ID_Musica: 'm1', Tom: 'G', Letra: 'G\nletra' }
] as any;
const rep = [{ ID: 'r0', ID_Culto: 'c1', ID_Versao: 'v0', Ordem: 1 }, { ID: 'r1', ID_Culto: 'c1', ID_Versao: 'v1', Ordem: 2 }] as any;
const palco = () => render(<StageModeModal culto={culto} repertorio={rep} versoes={versoes} musicas={musicas} notas={[]} onClose={() => {}} />);
const atual = () => screen.getByRole('heading', { level: 2 }).textContent;

afterEach(() => { cleanup(); localStorage.clear(); });

describe('pedal no palco', () => {
  it('PageDown no fim da letra passa de música e PageUp no topo volta', () => {
    palco();
    fireEvent.keyDown(window, { key: 'PageDown' });
    expect(atual()).toBe('Segunda');
    fireEvent.keyDown(window, { key: 'PageUp' });
    expect(atual()).toBe('Primeira');
  });
});

describe('capotraste', () => {
  it('mostra as formas do capo sem mudar o tom que soa, e lembra por versão', () => {
    const { container, unmount } = palco();
    fireEvent.change(screen.getByTitle('Capotraste'), { target: { value: '2' } });
    expect(container.textContent).toContain('G    D');
    expect(container.textContent).toContain('formas de G');
    unmount();
    palco();
    expect((screen.getByTitle('Capotraste') as HTMLSelectElement).value).toBe('2');
  });
});

describe('bater o tempo', () => {
  it('calcula o BPM e recomeça depois de uma pausa', () => {
    expect(bpmDosToques([0, 500, 1000, 1500])).toBe(120);
    expect(bpmDosToques([0, 500])).toBeUndefined();
    expect(bpmDosToques([0, 500, 1000, 9000, 9750, 10500])).toBe(80);
  });
});

describe('tom por ministro', () => {
  it('traz a última vez de cada um', () => {
    const cultos = [
      { ID: 'a', Data: '2026-10-01T20:00', Status: 'Concluído' },
      { ID: 'b', Data: '2026-11-01T20:00', Status: 'Concluído' }
    ] as any;
    const repertorio = [
      { ID: '1', ID_Culto: 'a', ID_Versao: 'v0', Dirigente: 'Ana', Tom_Culto: 'G' },
      { ID: '2', ID_Culto: 'b', ID_Versao: 'v0', Dirigente: 'Ana' },
      { ID: '3', ID_Culto: 'a', ID_Versao: 'v0', Dirigente: 'Beto', Tom_Culto: 'E' }
    ] as any;
    const r = tomPorMinistro('v0', cultos, repertorio, versoes, new Date(2026, 11, 1));
    expect(r.map((x) => [x.ministro, x.tom, x.data])).toEqual([['Ana', 'A', '01/11/2026'], ['Beto', 'E', '01/10/2026']]);
  });
});
