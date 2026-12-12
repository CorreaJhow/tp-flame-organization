import React, { useState } from 'react';
import { Users, X } from 'lucide-react';
import { Culto, Integrante } from '../types';
import { storage } from '../services/storage';
import { escalados, funcoesDe, naoPode } from '../utils/escala';

export const EscalaCulto: React.FC<{ culto: Culto; onDataChanged: () => void }> = ({ culto, onDataChanged }) => {
  const [editando, setEditando] = useState(false);
  const integrantes: Integrante[] = storage.getIntegrantes();
  const lista = escalados(culto, integrantes);

  const salvar = (integranteId: string, funcao: string | null) => {
    const resto = (culto.Escala || []).filter((e) => e.integranteId !== integranteId);
    storage.updateCulto(culto.ID, { Escala: funcao === null ? resto : [...resto, { integranteId, funcao }] });
    onDataChanged();
  };

  return (
    <div className="bg-canvas p-3 rounded-xl border border-line/80 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-bold text-brand-ink text-[11px] uppercase flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" /> Escala
        </span>
        <button onClick={() => setEditando(true)} className="text-xs font-bold text-brand-ink hover:underline">
          {lista.length ? 'Editar escala' : 'Montar escala'}
        </button>
      </div>

      {lista.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {lista.map(({ integrante, funcao }) => (
            <li key={integrante.ID} className="text-[11px] px-2 py-1 rounded-lg border border-line bg-surface text-fg-soft">
              <strong className="text-fg">{integrante.Nome.split(' ')[0]}</strong> · {funcao}
              {naoPode(integrante, culto) && <span className="text-red-400 font-bold"> · não pode</span>}
            </li>
          ))}
        </ul>
      )}

      {editando && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div role="dialog" aria-label="Escala do culto" className="bg-surface border border-line w-full max-w-md rounded-2xl p-5 space-y-3 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-line pb-2">
              <h3 className="text-sm font-bold text-fg">Escala de {culto.Nome_Evento}</h3>
              <button onClick={() => setEditando(false)} aria-label="Fechar" className="p-1 text-fg-muted hover:text-fg">
                <X className="w-4 h-4" />
              </button>
            </div>

            {integrantes.length === 0 && <p className="text-xs text-fg-muted">Cadastre os integrantes em Mais &gt; Equipe.</p>}

            {integrantes.map((i) => {
              const atual = culto.Escala?.find((e) => e.integranteId === i.ID);
              const funcoes = funcoesDe(i);
              if (atual && !funcoes.includes(atual.funcao)) funcoes.push(atual.funcao);
              return (
                <div key={i.ID} className="flex items-center gap-2">
                  <label className="flex items-center gap-2 text-xs text-fg flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={!!atual}
                      onChange={(e) => salvar(i.ID, e.target.checked ? funcoes[0] || 'Apoio' : null)}
                      className="w-4 h-4 accent-brand"
                    />
                    <span className="truncate">{i.Nome}</span>
                    {naoPode(i, culto) && <span className="text-[11px] font-bold text-red-400 shrink-0">não pode nesse dia</span>}
                  </label>
                  {atual && funcoes.length > 1 && (
                    <select
                      aria-label={`Função de ${i.Nome}`}
                      value={atual.funcao}
                      onChange={(e) => salvar(i.ID, e.target.value)}
                      className="text-[11px] font-bold rounded-lg bg-canvas text-fg-soft border border-line px-1.5 py-1"
                    >
                      {funcoes.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
