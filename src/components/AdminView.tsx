import React, { useState } from 'react';
import {
  LogOut,
  ShieldCheck,
  HardDrive,
  CheckCircle2,
  ArrowLeft,
  RefreshCw,
  UserCircle2
} from 'lucide-react';
import { storage } from '../services/storage';
import { Lixeira } from './Lixeira';
import { ViewTab } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

interface AdminViewProps {
  onDataChanged: () => void;
  totalMusicas: number;
  totalVersoes: number;
  totalCultos: number;
  totalIntegrantes: number;
  onNavigate?: (tab: ViewTab) => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  onDataChanged,
  totalMusicas,
  totalVersoes,
  totalCultos,
  totalIntegrantes,
  onNavigate
}) => {
  const { showToast } = useToast();
  const { user, signOut, linkPasswordToAccount, hasPasswordProvider } = useAuth();
  const [isSyncing, setIsSyncing] = useState(false);

  // Adicionar e-mail/senha numa conta que hoje só entra por Google
  const [linkPasswordInput, setLinkPasswordInput] = useState('');
  const [linkPasswordSuccess, setLinkPasswordSuccess] = useState(false);
  const [isLinkingPassword, setIsLinkingPassword] = useState(false);

  const handleLinkPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (linkPasswordInput.trim().length < 6) {
      showToast('A senha precisa ter pelo menos 6 caracteres.', 'warning');
      return;
    }
    setIsLinkingPassword(true);
    try {
      await linkPasswordToAccount(linkPasswordInput.trim());
      setLinkPasswordSuccess(true);
      setLinkPasswordInput('');
      showToast('Senha adicionada! Essa conta agora aceita login por Google ou e-mail/senha.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Não foi possível adicionar a senha.', 'warning');
    } finally {
      setIsLinkingPassword(false);
    }
  };

  const handleCheckConnection = async () => {
    setIsSyncing(true);
    const res = await storage.syncWithGas();
    setIsSyncing(false);
    if (res.success) {
      showToast('Conectado ao banco de dados em tempo real.', 'success');
    } else {
      showToast('Sem conexão com o banco agora — os dados salvos neste aparelho continuam disponíveis offline.', 'warning');
    }
    onDataChanged();
  };

  return (
    <div className="space-y-6 pb-28">
      {onNavigate && (
        <button
          onClick={() => onNavigate('mais')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-ink hover:underline bg-surface border border-line/80 px-3 py-2 rounded-xl transition-all active:scale-95"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para Mais</span>
        </button>
      )}

      {/* Header Banner */}
      <div className="bg-surface border border-line/80 rounded-3xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-brand/10 text-brand-ink border border-brand/20 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-fg leading-tight">
              Painel de Administração
            </h2>
            <p className="text-xs text-fg-muted">
              Configurações e status do sistema
            </p>
          </div>
        </div>
      </div>

      {/* Conta Google conectada */}
      {user && (
        <section className="bg-surface border border-line/80 rounded-3xl p-5 shadow-lg space-y-3">
          <h3 className="text-sm font-bold text-fg flex items-center gap-2">
            <UserCircle2 className="w-4 h-4 text-brand-ink" />
            Sua Conta
          </h3>
          <div className="flex items-center justify-between gap-3 p-3 bg-canvas border border-line rounded-2xl">
            <div className="min-w-0">
              <p className="text-xs font-bold text-fg truncate">{user.displayName || 'Conta conectada'}</p>
              <p className="text-[11px] text-fg-muted truncate">{user.email}</p>
            </div>
            <button
              onClick={() => signOut()}
              className="shrink-0 py-1.5 px-3 rounded-xl bg-surface-hover hover:bg-red-950/40 text-fg-soft hover:text-red-400 border border-line-strong text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>

          {!hasPasswordProvider && (
            <form onSubmit={handleLinkPassword} className="space-y-2 pt-1">
              <label className="text-[11px] text-fg-muted leading-relaxed block">
                Essa conta hoje só entra por Google. Definir uma senha aqui permite logar
                também por e-mail/senha com o mesmo e-mail — útil pra dar acesso a essa
                conta (ex.: uma automação) sem compartilhar a senha do Google.
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={linkPasswordInput}
                  onChange={(e) => setLinkPasswordInput(e.target.value)}
                  placeholder="Nova senha (mín. 6 caracteres)..."
                  className="flex-1 bg-canvas border border-line rounded-xl px-3 py-2 text-xs text-fg focus:outline-none focus:border-brand"
                />
                <button
                  type="submit"
                  disabled={isLinkingPassword}
                  className="py-2 px-3.5 rounded-xl bg-surface-hover border border-line-strong hover:border-brand text-fg font-bold text-xs disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {isLinkingPassword ? 'Salvando...' : 'Definir senha'}
                </button>
              </div>
              {linkPasswordSuccess && (
                <p className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Senha definida com sucesso!
                </p>
              )}
            </form>
          )}
        </section>
      )}

      <Lixeira />

      {/* Database Status */}
      <section className="bg-surface border border-line/80 rounded-3xl p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-fg flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-brand-ink" />
            Status do Banco de Dados & Registros
          </h3>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Produção Ativa
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
          <div className="bg-canvas border border-line p-3 rounded-2xl">
            <span className="text-fg-muted text-[10px] uppercase font-bold block mb-1">Músicas</span>
            <span className="text-xl font-black text-fg">{totalMusicas}</span>
          </div>
          <div className="bg-canvas border border-line p-3 rounded-2xl">
            <span className="text-fg-muted text-[10px] uppercase font-bold block mb-1">Versões</span>
            <span className="text-xl font-black text-fg">{totalVersoes}</span>
          </div>
          <div className="bg-canvas border border-line p-3 rounded-2xl">
            <span className="text-fg-muted text-[10px] uppercase font-bold block mb-1">Cultos</span>
            <span className="text-xl font-black text-fg">{totalCultos}</span>
          </div>
          <div className="bg-canvas border border-line p-3 rounded-2xl">
            <span className="text-fg-muted text-[10px] uppercase font-bold block mb-1">Integrantes</span>
            <span className="text-xl font-black text-fg">{totalIntegrantes}</span>
          </div>
        </div>

        <div className="p-3.5 bg-canvas border border-line rounded-2xl flex items-center justify-between text-xs text-fg-muted">
          <span className="font-medium text-fg-soft">
            Todas as alterações, adições e exclusões são salvas e sincronizadas em tempo real.
          </span>
          <button
            onClick={handleCheckConnection}
            disabled={isSyncing}
            className="py-1.5 px-3 rounded-xl bg-surface-hover hover:bg-chip border border-line-strong text-fg font-bold text-[11px] flex items-center gap-1.5 transition-all shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Verificando...' : 'Verificar Conexão'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
