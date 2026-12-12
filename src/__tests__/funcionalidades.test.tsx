import { describe, it, expect, vi, beforeEach } from 'vitest';

const banco: Record<string, any[]> = {};
vi.mock('../services/firestoreLixeira', () => ({
  getApagadosFirestore: vi.fn(async (c: string) => (banco[c] ?? []).filter((d) => d.Excluido_Em)),
  restaurarFirestore: vi.fn(async () => undefined)
}));
vi.mock('../services/firebase', () => ({ db: {}, auth: { currentUser: null }, googleProvider: {} }));
vi.mock('firebase/firestore', () => ({ collection: vi.fn(), onSnapshot: vi.fn(), query: vi.fn(), orderBy: vi.fn(), limit: vi.fn() }));
vi.mock('../services/firestoreLogs', () => ({ addLogFirestore: vi.fn(async () => undefined) }));

import { mensagemSetlist } from '../utils/mensagemSetlist';
import { storage } from '../services/storage';
import { restaurarFirestore } from '../services/firestoreLixeira';

describe('mensagem do setlist', () => {
  const culto = { ID: 'c1', Nome_Evento: 'Culto de Domingo', Data: '2026-12-20T18:30', Status: 'Confirmado', Observacoes: 'Chegar 17:50' } as any;
  const musicas = [{ ID: 'm1', Nome: 'Primeira' }, { ID: 'm2', Nome: 'Segunda' }] as any;
  const versoes = [{ ID: 'v1', ID_Musica: 'm1', Tom: 'E' }, { ID: 'v2', ID_Musica: 'm2', Tom: 'B', Modo: 'Menor' }] as any;
  const repertorio = [
    { ID: 'r2', ID_Culto: 'c1', ID_Versao: 'v2', Ordem: 2 },
    { ID: 'r1', ID_Culto: 'c1', ID_Versao: 'v1', Ordem: 1, Tom_Culto: 'D', Dirigente: 'Ana' },
    { ID: 'r3', ID_Culto: 'outro', ID_Versao: 'v1', Ordem: 1 }
  ] as any;
  const arquivos = [
    { ID_Versao: 'v1', Tipo: 'Spotify', URL: 'https://spotify/1' },
    { ID_Versao: 'v1', Tipo: 'Youtube', URL: 'https://youtube/1' }
  ] as any;

  it('lista em ordem, com tom do culto, ministro e link do YouTube', () => {
    const texto = mensagemSetlist(culto, repertorio, versoes, musicas, arquivos);
    expect(texto).toContain('*Culto de Domingo*');
    expect(texto).toContain('20/12');
    expect(texto).toContain('Chegar 17:50');
    expect(texto).toContain('1. Primeira | Tom D (Ana)\nhttps://youtube/1');
    expect(texto).toContain('2. Segunda | Tom Bm');
    expect(texto).not.toContain('spotify');
  });
});

describe('lixeira', () => {
  const na = '2026-12-10T10:00:00.000Z';
  const junto = '2026-12-10T10:00:00.040Z';
  const antes = '2026-12-01T09:00:00.000Z';
  beforeEach(() => {
    vi.mocked(restaurarFirestore).mockClear();
    banco.musicas = [{ ID: 'm1', Nome: 'Primeira', Excluido_Em: na }];
    banco.versoes = [{ ID: 'v1', ID_Musica: 'm1', Excluido_Em: junto }, { ID: 'vVelha', ID_Musica: 'm1', Excluido_Em: antes }];
    banco.notas = [{ ID: 'n1', ID_Versao: 'v1', Excluido_Em: junto }];
    banco.arquivos = [];
    banco.repertorio = [{ ID: 'r1', ID_Culto: 'c1', ID_Versao: 'v1', Excluido_Em: junto }];
    banco.cultos = [{ ID: 'c1', Nome_Evento: 'Culto', Excluido_Em: antes }];
    banco.integrantes = [];
  });

  it('lista do mais novo para o mais antigo', async () => {
    const itens = await storage.getLixeira();
    expect(itens.map((i) => [i.tipo, i.nome])).toEqual([['musicas', 'Primeira'], ['cultos', 'Culto']]);
  });

  it('restaurar música traz o que foi apagado junto, e não o que foi apagado antes', async () => {
    await storage.restaurar('musicas', 'm1');
    const ids = vi.mocked(restaurarFirestore).mock.calls.map(([, id]) => id).sort();
    // r1 é de um culto que continua apagado: não volta
    expect(ids).toEqual(['m1', 'n1', 'v1']);
  });

  it('restaurar culto não traz repertório apagado em outra ação', async () => {
    await storage.restaurar('cultos', 'c1');
    expect(vi.mocked(restaurarFirestore).mock.calls.map(([, id]) => id)).toEqual(['c1']);
  });
});
