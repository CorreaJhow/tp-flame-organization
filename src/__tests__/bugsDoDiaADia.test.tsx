import { render, cleanup } from '@testing-library/react';
import { afterEach, describe, it, expect } from 'vitest';
import { getExecucoes } from '../utils/songHistory';
import { formatKeyDisplay } from '../utils/chordTransposer';
import { classifyLine } from '../utils/chordLine';
import { normalizarStatus, paraCampoDataHora } from '../utils/cultoOrder';
import { ChordViewer } from '../components/ChordViewer';

afterEach(cleanup);

const versoes = [{ ID: 'v1', ID_Musica: 'm1', Tom: 'E' }] as any;
const repertorio = [{ ID: 'r1', ID_Culto: 'c1', ID_Versao: 'v1', Ordem: 1 }] as any;
const culto = (Data: string) => [{ ID: 'c1', Data, Status: 'Em Preparação', Nome_Evento: 'Culto' }] as any;
const agora = new Date(2026, 11, 12, 20, 0);

describe('histórico de execuções', () => {
  it('culto que ainda não começou não conta como tocado', () => {
    expect(getExecucoes('v1', culto('2026-12-13T18:30'), repertorio, [], versoes, agora)).toHaveLength(0);
  });
  it('culto que já aconteceu conta', () => {
    expect(getExecucoes('v1', culto('2026-12-12T18:30'), repertorio, [], versoes, agora)).toHaveLength(1);
  });
});

describe('tons com bemol', () => {
  it('transpor para um tom de bemol usa bemol', () => {
    expect(formatKeyDisplay('G', 'Maior', 3)).toBe('Bb');
    expect(formatKeyDisplay('A', 'Menor', 5)).toBe('Dm');
    expect(formatKeyDisplay('C', 'Menor', 0)).toBe('Cm');
  });
  it('tons com sustenido continuam com sustenido', () => {
    expect(formatKeyDisplay('E', 'Maior', 2)).toBe('F#');
    expect(formatKeyDisplay('A', 'Menor', 4)).toBe('C#m');
  });
  it('tom sem transposição mantém a grafia cadastrada', () => {
    expect(formatKeyDisplay('A#', 'Maior', 0)).toBe('A#');
  });
});

describe('linha de acorde x letra', () => {
  it.each(['E a paz', 'E em ti', 'E a Ele a glória'])('"%s" é letra', (linha) => {
    expect(classifyLine(linha).kind).toBe('lyrics');
  });
  it.each(['C   G/B   Am7', 'E A', 'F#m7(b5)  B7'])('"%s" é linha de acorde', (linha) => {
    expect(classifyLine(linha).kind).toBe('chords');
  });
});

describe('alinhamento da cifra', () => {
  it('mantém a coluna do acorde seguinte quando o transposto fica maior', () => {
    const { container } = render(<ChordViewer text={'C    G'} semitones={1} />);
    expect(container.textContent).toBe('C#   G#');
  });
});

describe('culto', () => {
  it('status antigos viram os atuais', () => {
    expect(normalizarStatus('Planejamento')).toBe('Em Preparação');
    expect(normalizarStatus('Realizado')).toBe('Concluído');
    expect(normalizarStatus('Cancelado')).toBe('Cancelado');
    expect(normalizarStatus(undefined)).toBe('Em Preparação');
  });
  it('data gravada em UTC aparece no campo com a hora local', () => {
    const d = new Date(2026, 8, 12, 20, 30);
    expect(paraCampoDataHora(d.toISOString())).toBe('2026-09-12T20:30');
    expect(paraCampoDataHora('2026-10-11T18:30')).toBe('2026-10-11T18:30');
    expect(paraCampoDataHora('')).toBe('');
  });
});
