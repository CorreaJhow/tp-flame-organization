import React, { useState } from 'react';
import { Culto, Integrante } from '../types';
import { storage } from '../services/storage';
import { diaDoCulto, naoPode } from '../utils/escala';

const CHAVE = 'tp_flame_sou';

/** "Você está escalado como…" no Início, para o próximo culto. */
export const MinhaEscala: React.FC<{ culto: Culto; meuEmail?: string | null; onDataChanged: () => void }> = ({ culto, meuEmail, onDataChanged }) => {
  const [sou, setSou] = useState(() => localStorage.getItem(CHAVE) || '');
  const integrantes: Integrante[] = storage.getIntegrantes();
  if (integrantes.length === 0) return null;

  const porEmail = meuEmail ? integrantes.find((i) => i.Email?.trim().toLowerCase() === meuEmail.toLowerCase()) : undefined;
  const eu = porEmail || integrantes.find((i) => i.ID === sou);

  const escolher = (id: string) => {
    localStorage.setItem(CHAVE, id);
    setSou(id);
  };

  if (!eu) {
    return (
      <label className="flex items-center gap-2 text-xs text-fg-muted">
        Pra ver sua escala, quem é você?
        <select value="" onChange={(e) => escolher(e.target.value)} className="rounded-lg bg-canvas text-fg border border-line px-2 py-1">
          <option value="">Escolha</option>
          {integrantes.map((i) => <option key={i.ID} value={i.ID}>{i.Nome}</option>)}
        </select>
      </label>
    );
  }

  const funcao = culto.Escala?.find((e) => e.integranteId === eu.ID)?.funcao;
  const fora = naoPode(eu, culto);
  const alternar = () => {
    const dia = diaDoCulto(culto);
    const dias = eu.Indisponivel || [];
    storage.updateIntegrante(eu.ID, { Indisponivel: fora ? dias.filter((d) => d !== dia) : [...dias, dia].sort() });
    onDataChanged();
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 bg-canvas/90 rounded-2xl px-4 py-3 border border-line/80 text-xs">
      <span className="text-fg">
        {fora ? 'Você marcou que não pode nesse culto.' : funcao ? <>Você está escalado: <strong className="text-brand-ink">{funcao}</strong></> : 'Você não está na escala.'}
        {!porEmail && (
          <button onClick={() => escolher('')} className="ml-2 text-fg-muted underline">não é {eu.Nome.split(' ')[0]}?</button>
        )}
      </span>
      {diaDoCulto(culto) && (
        <button onClick={alternar} className="rounded-lg border border-line px-2.5 py-1.5 font-bold text-fg-soft">
          {fora ? 'Agora posso' : 'Não vou poder'}
        </button>
      )}
    </div>
  );
};
