import React, { useState } from 'react';
import { Users, Plus, Phone, Mail, X, Trash2, Edit2, Check, ArrowLeft } from 'lucide-react';
import { Integrante, ViewTab } from '../types';
import { storage } from '../services/storage';
import { ConfirmModal } from './ConfirmModal';
import { tonsDoIntegrante } from '../utils/escala';
import { formatarData } from '../utils/songHistory';
import { useToast } from '../context/ToastContext';

interface IntegrantesViewProps {
  integrantes: Integrante[];
  onOpenNewMemberModal: () => void;
  onDataChanged: () => void;
  onNavigate?: (tab: ViewTab) => void;
}

const AVAILABLE_ROLES = [
  'Ministro / Vocal',
  'Vocal Lead',
  'Violão',
  'Guitarra',
  'Baixo',
  'Teclado',
  'Bateria',
  'Som / Áudio',
  'Mídia / Projeção'
];

export const IntegrantesView: React.FC<IntegrantesViewProps> = ({
  integrantes,
  onDataChanged,
  onNavigate
}) => {
  const { showToast } = useToast();
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<Integrante | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<{ id: string; name: string } | null>(null);
  
  const [nome, setNome] = useState('');
  const [selectedFuncoes, setSelectedFuncoes] = useState<string[]>(['Vocal Lead']);
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [indisponivel, setIndisponivel] = useState<string[]>([]);
  const hoje = new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD local

  const handleOpenAdd = () => {
    setEditingMember(null);
    setNome('');
    setSelectedFuncoes(['Ministro / Vocal']);
    setEmail('');
    setTelefone('');
    setIndisponivel([]);
    setShowModal(true);
  };

  const handleOpenEdit = (member: Integrante) => {
    setEditingMember(member);
    setNome(member.Nome);
    const roles = String(member.Funcao || '').split(',').map((r) => r.trim()).filter(Boolean);
    setSelectedFuncoes(roles.length > 0 ? roles : ['Ministro / Vocal']);
    setEmail(member.Email || '');
    setTelefone(member.Telefone || '');
    setIndisponivel((member.Indisponivel || []).filter((d) => d >= hoje));
    setShowModal(true);
  };

  const toggleRole = (role: string) => {
    if (selectedFuncoes.includes(role)) {
      if (selectedFuncoes.length > 1) {
        setSelectedFuncoes(selectedFuncoes.filter((r) => r !== role));
      }
    } else {
      setSelectedFuncoes([...selectedFuncoes, role]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;

    const funcaoStr = selectedFuncoes.join(', ');

    if (editingMember) {
      storage.updateIntegrante(editingMember.ID, {
        Nome: nome.trim(),
        Funcao: funcaoStr,
        Email: email.trim(),
        Telefone: telefone.trim(),
        Indisponivel: indisponivel
      });
      showToast('Integrante atualizado com sucesso!', 'success');
    } else {
      const novo = storage.addIntegrante({
        Nome: nome.trim(),
        Funcao: funcaoStr,
        Email: email.trim(),
        Telefone: telefone.trim(),
        Ativo: true
      });
      if (indisponivel.length) storage.updateIntegrante(novo.ID, { Indisponivel: indisponivel });
      showToast('Integrante cadastrado com sucesso!', 'success');
    }

    setShowModal(false);
    onDataChanged();
  };

  const handleDeleteMember = (id: string, name: string) => {
    setMemberToDelete({ id, name });
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Top Mobile Back Navigation */}
      {onNavigate && (
        <button
          onClick={() => onNavigate('mais')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-ink hover:underline bg-surface border border-line/80 px-3 py-2 rounded-xl transition-all active:scale-95"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para Mais</span>
        </button>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-fg tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-ink" />
            Equipe de Louvor
          </h2>
          <p className="text-xs text-fg-muted">
            {integrantes.length} integrantes com funções flexíveis e multi-instrumentistas
          </p>
        </div>

        <button
          id="add-team-member-button"
          onClick={handleOpenAdd}
          className="py-2.5 px-3.5 rounded-xl bg-brand hover:bg-brand-hover text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Cadastrar Músico</span>
        </button>
      </div>

      {/* Team Cards Grid */}
      {integrantes.length === 0 ? (
        <div className="text-center py-12 bg-surface rounded-2xl border border-line/80 p-6 space-y-3">
          <Users className="w-10 h-10 text-fg-faint mx-auto" />
          <div>
            <h3 className="text-sm font-bold text-fg">Nenhum integrante cadastrado</h3>
            <p className="text-xs text-fg-muted">
              Cadastre os vocalistas e instrumentistas da sua equipe para montar escalas de louvor.
            </p>
          </div>
          <button
            onClick={handleOpenAdd}
            className="py-2.5 px-4 rounded-xl bg-brand text-slate-950 font-black text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Primeiro Integrante</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {integrantes.map((member) => {
            const roles = String(member.Funcao || '').split(',').map((r) => r.trim()).filter(Boolean);

            return (
              <div
                key={member.ID}
                className="bg-surface border border-line/80 rounded-2xl p-4 space-y-3 shadow-md relative group hover:border-line-strong transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand-ink font-black text-sm flex items-center justify-center border border-brand/20 shrink-0">
                      {member.Nome.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-fg leading-tight">
                        {member.Nome}
                      </h3>

                      {/* Roles Badges / Multi-Instrument Tags */}
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {roles.map((r) => (
                          <span
                            key={r}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-brand/10 text-brand-ink border border-brand/20 inline-block"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(member)}
                      className="p-1.5 text-fg-muted hover:text-brand-ink hover:bg-chip rounded-lg transition-colors"
                      title="Editar Integrante"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteMember(member.ID, member.Nome)}
                      className="p-1.5 text-fg-muted hover:text-red-400 hover:bg-red-950/40 rounded-lg transition-colors"
                      title="Remover Integrante"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-xs space-y-1 pt-2 text-fg-muted border-t border-line/60">
                  {member.Email && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-fg-subtle shrink-0" />
                      <span className="truncate">{member.Email}</span>
                    </div>
                  )}
                  {member.Telefone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-fg-subtle shrink-0" />
                      <span>{member.Telefone}</span>
                    </div>
                  )}
                  {member.Indisponivel?.some((d) => d >= hoje) && (
                    <div>Não pode: {member.Indisponivel.filter((d) => d >= hoje).map((d) => formatarData(`${d}T12:00`)).join(', ')}</div>
                  )}
                  {(() => {
                    const tons = tonsDoIntegrante(member, storage.getCultos(), storage.getRepertorio(), storage.getVersoes(), storage.getMusicas());
                    if (!tons.length) return null;
                    return (
                      <details>
                        <summary className="cursor-pointer font-bold text-brand-ink">Tons que canta ({tons.length})</summary>
                        <ul className="pt-1">{tons.map((t) => <li key={t.musica}>{t.musica}: {t.tom}</li>)}</ul>
                      </details>
                    );
                  })()}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New / Edit Member Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-line w-full max-w-md rounded-2xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-line pb-2">
              <h3 className="text-sm font-bold text-fg">
                {editingMember ? 'Editar Integrante' : 'Novo Integrante'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-fg-muted hover:text-fg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-fg-soft block mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="ex: Davi Silva"
                  className="w-full bg-canvas border border-line rounded-xl p-3 text-xs text-fg focus:outline-none focus:border-brand"
                  required
                />
              </div>

              {/* Multi-Instrument Selection Chips */}
              <div>
                <label className="text-xs font-bold text-fg-soft block mb-1">
                  Funções & Instrumentos (Selecione todas que se aplicam)
                </label>
                <div className="flex flex-wrap gap-1.5 bg-canvas p-3 rounded-xl border border-line">
                  {AVAILABLE_ROLES.map((role) => {
                    const isSelected = selectedFuncoes.includes(role);
                    return (
                      <button
                        type="button"
                        key={role}
                        onClick={() => toggleRole(role)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                          isSelected
                            ? 'bg-brand text-slate-950 font-extrabold shadow-sm'
                            : 'bg-surface-hover text-fg-muted border border-line hover:text-fg'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                        <span>{role}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-fg-subtle mt-1">
                  Selecione múltiplos instrumentos para o mesmo integrante (ex: Ministro + Baixo + Violão).
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-fg-soft block mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ex: davi@tpflame.org"
                  className="w-full bg-canvas border border-line rounded-xl p-3 text-xs text-fg focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-fg-soft block mb-1">
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(11) 98765-4321"
                  className="w-full bg-canvas border border-line rounded-xl p-3 text-xs text-fg focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="dia-fora" className="text-xs font-bold text-fg-soft block mb-1">
                  Dias em que não pode
                </label>
                <input
                  id="dia-fora"
                  type="date"
                  min={hoje}
                  value=""
                  onChange={(e) => {
                    const dia = e.target.value;
                    if (dia && !indisponivel.includes(dia)) setIndisponivel([...indisponivel, dia].sort());
                  }}
                  className="w-full bg-canvas border border-line rounded-xl p-3 text-xs text-fg focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {indisponivel.map((d) => (
                    <button
                      type="button"
                      key={d}
                      onClick={() => setIndisponivel(indisponivel.filter((x) => x !== d))}
                      aria-label={`Tirar o dia ${formatarData(`${d}T12:00`)}`}
                      className="px-2 py-1 rounded-lg text-xs font-bold border border-line text-fg-soft flex items-center gap-1"
                    >
                      {formatarData(`${d}T12:00`)} <X className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-2 text-xs text-fg-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-brand text-slate-950 font-black text-xs shadow-md"
                >
                  {editingMember ? 'Atualizar' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Confirm Delete Member Modal */}
      <ConfirmModal
        isOpen={!!memberToDelete}
        title="Remover Integrante"
        message={`Tem certeza que deseja remover ${memberToDelete?.name} da equipe de louvor?`}
        confirmText="Sim, Remover"
        onConfirm={() => {
          if (memberToDelete) {
            storage.deleteIntegrante(memberToDelete.id);
            onDataChanged();
            showToast('Integrante removido com sucesso!', 'success');
            setMemberToDelete(null);
          }
        }}
        onClose={() => setMemberToDelete(null)}
      />
    </div>
  );
};
