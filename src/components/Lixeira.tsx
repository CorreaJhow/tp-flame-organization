import React, { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { storage, ItemLixeira } from '../services/storage';
import { useToast } from '../context/ToastContext';

const ROTULO = { musicas: 'Música', cultos: 'Culto', integrantes: 'Integrante' };

/** Lê os apagados só quando alguém pede: não pesa na abertura do app. */
export const Lixeira: React.FC = () => {
  const { showToast } = useToast();
  const [itens, setItens] = useState<ItemLixeira[] | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const executar = async (acao: () => Promise<void>) => {
    setOcupado(true);
    try {
      await acao();
    } catch {
      showToast('Não consegui ler a lixeira. Confira a conexão e tente de novo.', 'error');
    } finally {
      setOcupado(false);
    }
  };

  const carregar = () => executar(async () => setItens(await storage.getLixeira()));

  const restaurar = (item: ItemLixeira) => executar(async () => {
    await storage.restaurar(item.tipo, item.id);
    setItens((atual) => atual?.filter((i) => i.id !== item.id) ?? null);
    showToast(`${ROTULO[item.tipo]} "${item.nome}" restaurado.`, 'success');
  });

  return (
    <section className="bg-surface border border-line/80 rounded-3xl p-5 shadow-lg space-y-3">
      <h3 className="text-sm font-bold text-fg flex items-center gap-2">
        <Trash2 className="w-4 h-4 text-brand-ink" />
        Lixeira
      </h3>

      {itens === null ? (
        <button
          onClick={carregar}
          disabled={ocupado}
          className="py-2 px-3.5 rounded-xl bg-surface-hover border border-line-strong text-fg font-bold text-xs disabled:opacity-50 cursor-pointer"
        >
          {ocupado ? 'Carregando...' : 'Ver itens apagados'}
        </button>
      ) : itens.length === 0 ? (
        <p className="text-xs text-fg-muted">Nada apagado.</p>
      ) : (
        <ul className="space-y-2">
          {itens.map((item) => (
            <li key={item.tipo + item.id} className="flex items-center justify-between gap-3 p-3 bg-canvas border border-line rounded-2xl">
              <div className="min-w-0">
                <p className="text-xs font-bold text-fg truncate">{item.nome}</p>
                <p className="text-[11px] text-fg-muted">
                  {ROTULO[item.tipo]} • apagado em {new Date(item.apagadoEm).toLocaleDateString('pt-BR')}
                </p>
              </div>
              <button
                onClick={() => restaurar(item)}
                disabled={ocupado}
                className="shrink-0 py-1.5 px-3 rounded-xl bg-surface-hover border border-line-strong hover:border-brand text-fg text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
