import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { EscalaCulto } from '../components/EscalaCulto';
import { MinhaEscala } from '../components/MinhaEscala';
import { mensagemSetlist } from '../utils/mensagemSetlist';
import { tonsDoIntegrante } from '../utils/escala';
import { iniciarMetronomo } from '../utils/metronomo';

const equipe = [
  { ID: 'i1', Nome: 'Letícia Souza', Funcao: 'Vocal Lead, Violão', Email: 'leticia@exemplo.com' },
  { ID: 'i2', Nome: 'Davi', Funcao: 'Baixo', Email: '', Indisponivel: ['2026-12-13'] }
] as any;
const updateCulto = vi.fn();
const updateIntegrante = vi.fn();
vi.mock('../services/storage', () => ({
  storage: {
    getIntegrantes: () => equipe,
    updateCulto: (...a: unknown[]) => updateCulto(...a),
    updateIntegrante: (...a: unknown[]) => updateIntegrante(...a)
  }
}));

const culto = { ID: 'c1', Data: '2026-12-13T18:30', Nome_Evento: 'Domingo', Status: 'Em Preparação', Escala: [{ integranteId: 'i1', funcao: 'Violão' }] } as any;

afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks(); });

describe('escala do culto', () => {
  it('avisa quem não pode e grava a função escolhida', () => {
    render(<EscalaCulto culto={culto} onDataChanged={() => {}} />);
    fireEvent.click(screen.getByText('Editar escala'));
    expect(screen.getByText('não pode nesse dia')).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox', { name: /Davi/ }));
    expect(updateCulto).toHaveBeenCalledWith('c1', { Escala: [{ integranteId: 'i1', funcao: 'Violão' }, { integranteId: 'i2', funcao: 'Baixo' }] });
  });

  it('entra na mensagem do WhatsApp', () => {
    expect(mensagemSetlist(culto, [], [], [], [], equipe)).toContain('Violão: Letícia Souza');
  });

  it('mostra a minha função pelo e-mail e marca que não vou poder', () => {
    render(<MinhaEscala culto={culto} meuEmail="leticia@exemplo.com" onDataChanged={() => {}} />);
    expect(screen.getByText('Violão')).toBeTruthy();
    fireEvent.click(screen.getByText('Não vou poder'));
    expect(updateIntegrante).toHaveBeenCalledWith('i1', { Indisponivel: ['2026-12-13'] });
  });

  it('sem e-mail cadastrado, pergunta quem é e lembra', () => {
    render(<MinhaEscala culto={culto} meuEmail="outro@exemplo.com" onDataChanged={() => {}} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'i2' } });
    expect(screen.getByText('Você marcou que não pode nesse culto.')).toBeTruthy();
    expect(localStorage.getItem('tp_flame_sou')).toBe('i2');
  });
});

describe('tons de cada um', () => {
  it('vale o último tom, achando o ministro pelo primeiro nome sem acento', () => {
    const cultos = [{ ID: 'b', Data: '2026-11-01T20:00' }, { ID: 'a', Data: '2026-10-01T20:00' }] as any;
    const rep = [
      { ID_Culto: 'a', ID_Versao: 'v', Dirigente: 'leticia', Tom_Culto: 'G' },
      { ID_Culto: 'b', ID_Versao: 'v', Dirigente: 'Leticia', Tom_Culto: 'A' }
    ] as any;
    expect(tonsDoIntegrante(equipe[0], cultos, rep, [{ ID: 'v', ID_Musica: 'm', Tom: 'E' }] as any, [{ ID: 'm', Nome: 'Canção' }] as any))
      .toEqual([{ musica: 'Canção', tom: 'A' }]);
  });
});

describe('metrônomo', () => {
  it('agenda o clique no tempo, com acento no primeiro, e para', () => {
    vi.useFakeTimers();
    const cliques: { hz: number; quando: number }[] = [];
    const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
    const ctx = {
      currentTime: 0,
      destination: {},
      createOscillator: () => {
        const osc = { frequency: { value: 0 }, connect: (g: any) => g, start: (t: number) => cliques.push({ hz: osc.frequency.value, quando: t }), stop() {} };
        return osc;
      },
      createGain: () => ({ gain: param, connect() {} })
    } as any;
    const parar = iniciarMetronomo(ctx, 120, 4);
    for (let i = 0; i < 80; i++) { ctx.currentTime += 0.025; vi.advanceTimersByTime(25); }
    parar();
    const total = cliques.length;
    ctx.currentTime += 5; vi.advanceTimersByTime(5000);
    expect(cliques.length).toBe(total);
    expect(cliques.slice(0, 5).map((c) => c.hz)).toEqual([1500, 1000, 1000, 1000, 1500]);
    expect(cliques[1].quando - cliques[0].quando).toBeCloseTo(0.5);
    vi.useRealTimers();
  });
});
