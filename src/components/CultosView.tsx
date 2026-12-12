import React, { useState, useMemo } from 'react';
import { formatKeyDisplay, ALL_KEYS } from '../utils/chordTransposer';
import { 
  Calendar, 
  Plus, 
  Play, 
  Trash2, 
  ChevronUp, 
  ChevronDown, 
  Clock, 
  User, 
  Music2,
  Edit,
  Search,
  List,
  LayoutGrid,
  X,
  FileText,
  ExternalLink,
  AlertTriangle,
  Share2
} from 'lucide-react';
import { Culto, RepertorioItem, Versao, Musica, ViewTab } from '../types';
import { mensagemSetlist } from '../utils/mensagemSetlist';
import { tomPorMinistro } from '../utils/tomPorMinistro';
import { storage } from '../services/storage';
import { getLastPlayedInfo } from '../utils/songHistory';
import { sortCultos, normalizarStatus, paraCampoDataHora } from '../utils/cultoOrder';
import { matchMusica, sortMusicasAZ } from '../utils/songSearch';
import { ConfirmModal } from './ConfirmModal';
import { EscalaCulto } from './EscalaCulto';
import { useToast } from '../context/ToastContext';

interface CultosViewProps {
  cultos: Culto[];
  repertorio: RepertorioItem[];
  versoes: Versao[];
  musicas: Musica[];
  onOpenStageMode: (culto: Culto) => void;
  onOpenNewCultoModal: () => void;
  onDataChanged: () => void;
  onSelectSong?: (musica: Musica, ctx?: { versaoId: string; tom?: string }) => void;
  onNavigate?: (tab: ViewTab) => void;
}

export const CultosView: React.FC<CultosViewProps> = ({
  cultos,
  repertorio,
  versoes,
  musicas,
  onOpenStageMode,
  onOpenNewCultoModal,
  onDataChanged,
  onSelectSong,
  onNavigate
}) => {
  const { showToast } = useToast();
  const [cultoToDelete, setCultoToDelete] = useState<{ id: string; name: string } | null>(null);

  // Vazio até alguém tocar em um culto: a aba abre no primeiro da ordem
  const [selectedCultoId, setSelectedCultoId] = useState<string>('');

  const orderedCultos = useMemo(() => sortCultos(cultos), [cultos]);

  // View mode: 'detail' (focused repertoire of single culto) or 'list' (grid of all cultos)
  const [viewMode, setViewMode] = useState<'detail' | 'list'>('detail');

  // Single clean search input (searches name, date, notes)
  const [searchQuery, setSearchQuery] = useState('');

  // Add song to setlist modal state
  const [showAddSongModal, setShowAddSongModal] = useState(false);
  const [selectedVersaoIdToAdd, setSelectedVersaoIdToAdd] = useState('');
  const [dirigenteToAdd, setDirigenteToAdd] = useState('');
  const [obsToAdd, setObsToAdd] = useState('');
  const [tomToAdd, setTomToAdd] = useState('');
  const [songPickerQuery, setSongPickerQuery] = useState('');

  // Edit culto modal state
  const [showEditCultoModal, setShowEditCultoModal] = useState(false);
  const [editCultoName, setEditCultoName] = useState('');
  const [editCultoData, setEditCultoData] = useState('');
  const [editCultoStatus, setEditCultoStatus] = useState<Culto['Status']>('Em Preparação');
  const [editCultoObs, setEditCultoObs] = useState('');

  // Helper to format date into rich display parts
  const parseCultoDate = (isoStr?: string) => {
    if (!isoStr) {
      return {
        shortBadge: 'Sem Data',
        time: '--:--',
        fullTitle: 'Data não informada',
        day: '--',
        month: '---',
        dayOfWeek: '---'
      };
    }

    try {
      const dateObj = new Date(isoStr);
      if (isNaN(dateObj.getTime())) {
        return {
          shortBadge: isoStr,
          time: '',
          fullTitle: isoStr,
          day: '--',
          month: '---',
          dayOfWeek: '---'
        };
      }

      const dayOfWeekShort = dateObj.toLocaleDateString('pt-BR', { weekday: 'short' }).toUpperCase().replace('.', '');
      const day = dateObj.toLocaleDateString('pt-BR', { day: '2-digit' });
      const monthShort = dateObj.toLocaleDateString('pt-BR', { month: 'short' }).toUpperCase().replace('.', '');
      const monthLong = dateObj.toLocaleDateString('pt-BR', { month: 'long' });
      const year = dateObj.getFullYear();
      const time = dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

      const weekDayFull = dateObj.toLocaleDateString('pt-BR', { weekday: 'long' });
      const capitalizedWeekDay = weekDayFull.charAt(0).toUpperCase() + weekDayFull.slice(1);

      return {
        shortBadge: `${dayOfWeekShort} ${day}/${monthShort}`,
        time,
        fullTitle: `${capitalizedWeekDay}, ${day} de ${monthLong} às ${time}`,
        day,
        month: monthShort,
        year,
        dayOfWeek: dayOfWeekShort
      };
    } catch {
      return {
        shortBadge: isoStr,
        time: '',
        fullTitle: isoStr,
        day: '--',
        month: '---',
        dayOfWeek: '---'
      };
    }
  };

  // Filter cultos based on search query
  const filteredCultos = useMemo(() => {
    if (!searchQuery.trim()) return orderedCultos;
    const q = searchQuery.toLowerCase();
    return orderedCultos.filter((c) => {
      const nameMatch = c.Nome_Evento.toLowerCase().includes(q);
      const obsMatch = c.Observacoes ? c.Observacoes.toLowerCase().includes(q) : false;
      const dateMatch = c.Data ? c.Data.toLowerCase().includes(q) : false;
      
      // Also format date to search by day/month names (ex: "domingo", "agosto", "10/08")
      const parsed = parseCultoDate(c.Data);
      const parsedMatch = 
        parsed.fullTitle.toLowerCase().includes(q) || 
        parsed.shortBadge.toLowerCase().includes(q) ||
        parsed.time.includes(q);

      return nameMatch || obsMatch || dateMatch || parsedMatch;
    });
  }, [orderedCultos, searchQuery]);

  // Active selected Culto
  const currentCulto = cultos.find((c) => c.ID === selectedCultoId) || filteredCultos[0] || orderedCultos[0];

  const currentSetlist = currentCulto
    ? repertorio
        .filter((r) => r.ID_Culto === currentCulto.ID)
        .sort((a, b) => a.Ordem - b.Ordem)
    : [];

  const handleOpenEditModal = (culto: Culto) => {
    setEditCultoName(culto.Nome_Evento);
    setEditCultoData(paraCampoDataHora(culto.Data));
    setEditCultoStatus(normalizarStatus(culto.Status));
    setEditCultoObs(culto.Observacoes || '');
    setShowEditCultoModal(true);
  };

  const handleSaveEditCulto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCulto || !editCultoName.trim()) return;

    storage.updateCulto(currentCulto.ID, {
      Nome_Evento: editCultoName.trim(),
      Data: editCultoData,
      Status: editCultoStatus,
      Observacoes: editCultoObs.trim()
    });

    setShowEditCultoModal(false);
    showToast('Culto atualizado com sucesso!', 'success');
    onDataChanged();
  };

  /** Tom que essa pessoa usou da última vez nesta música ('' se nunca cantou). */
  const tomDe = (versaoId: string, ministro: string) =>
    tomPorMinistro(versaoId, cultos, repertorio, versoes)
      .find((q) => q.ministro.toLowerCase() === ministro.trim().toLowerCase())?.tom || '';

  const handleAddSongToSetlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCulto || !selectedVersaoIdToAdd) return;

    const item = storage.addSongToRepertorio(
      currentCulto.ID,
      selectedVersaoIdToAdd,
      dirigenteToAdd.trim(),
      obsToAdd.trim()
    );
    if (tomToAdd) storage.setRepertorioTom(item.ID, tomToAdd);
    setTomToAdd('');

    setSelectedVersaoIdToAdd('');
    setDirigenteToAdd('');
    setObsToAdd('');
    setShowAddSongModal(false);
    showToast('Música adicionada ao repertório!', 'success');
    onDataChanged();
  };

  const handleRemoveSong = (repId: string) => {
    storage.removeSongFromRepertorio(repId);
    showToast('Música removida do repertório', 'info');
    onDataChanged();
  };

  const handleShare = async () => {
    if (!currentCulto) return;
    const texto = mensagemSetlist(currentCulto, repertorio, versoes, musicas, storage.getArquivos(), storage.getIntegrantes());
    try {
      if (navigator.share) {
        await navigator.share({ text: texto });
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return; // fechou o compartilhar
    }
    try {
      await navigator.clipboard.writeText(texto);
      showToast('Setlist copiado. É só colar no WhatsApp.', 'success');
    } catch {
      showToast('Não consegui copiar o setlist neste aparelho.', 'error');
    }
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    if (!currentCulto) return;
    const items = [...currentSetlist];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= items.length) return;

    const temp = items[index];
    items[index] = items[targetIndex];
    items[targetIndex] = temp;

    storage.reorderRepertorio(
      currentCulto.ID,
      items.map((i) => i.ID)
    );
    onDataChanged();
  };

  return (
    <div className="space-y-4 pb-28">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-fg tracking-tight flex items-center gap-2">
            <Calendar className="w-5 h-5 text-brand-ink" />
            Escala & Agenda de Cultos
          </h2>
          <p className="text-xs text-fg-muted font-medium">
            {cultos.length} cultos agendados • Seleção rápida e controle de louvor
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* View Toggle (Repertório Detalhado vs Quadradinhos/Lista Completa) */}
          <div className="flex items-center bg-surface p-1 rounded-xl border border-line">
            <button
              onClick={() => setViewMode('detail')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                viewMode === 'detail'
                  ? 'bg-brand text-slate-950 font-black shadow-md'
                  : 'text-fg-muted hover:text-fg'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                viewMode === 'list'
                  ? 'bg-brand text-slate-950 font-black shadow-md'
                  : 'text-fg-muted hover:text-fg'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            id="add-culto-button"
            onClick={onOpenNewCultoModal}
            className="py-2.5 px-3.5 rounded-xl bg-brand hover:bg-brand-hover text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Culto</span>
          </button>
        </div>
      </div>

      {/* Clean Single Search Field */}
      <div className="relative">
        <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-3.5 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar por data, dia da semana ou nome do culto (ex: 10/08, Domingo, Celebração)..."
          className="w-full bg-surface border border-line rounded-xl pl-10 pr-8 py-3 text-xs text-fg placeholder-fg-subtle focus:outline-none focus:border-brand transition-colors"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-3 text-fg-subtle hover:text-fg text-xs font-bold"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Horizontal Tabs Bar with PROMINENT DATES (No Scrollbar) */}
      {filteredCultos.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          {filteredCultos.map((culto) => {
            const isSelected = currentCulto && currentCulto.ID === culto.ID;
            const dateInfo = parseCultoDate(culto.Data);
            const songCount = repertorio.filter((r) => r.ID_Culto === culto.ID).length;

            return (
              <button
                key={culto.ID}
                onClick={() => {
                  setSelectedCultoId(culto.ID);
                  setViewMode('detail');
                }}
                className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all border text-left shrink-0 active:scale-95 ${
                  isSelected
                    ? 'bg-brand text-slate-950 border-brand shadow-lg ring-2 ring-brand/30 font-black'
                    : 'bg-surface text-fg-soft border-line/80 hover:border-line-strong hover:text-fg'
                }`}
              >
                {/* Large Date Badge Header */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-black tracking-wide uppercase flex items-center gap-1 ${
                      isSelected ? 'text-slate-950' : 'text-brand-ink'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    {dateInfo.shortBadge} • {dateInfo.time}
                  </span>

                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded font-black ${
                      isSelected
                        ? 'bg-white/30 text-slate-950'
                        : 'bg-canvas text-fg-muted border border-line'
                    }`}
                  >
                    {songCount}m
                  </span>
                </div>

                {/* Culto Title */}
                <div
                  className={`text-xs mt-1 truncate max-w-[170px] ${
                    isSelected ? 'font-black text-slate-950' : 'font-medium text-fg-soft'
                  }`}
                >
                  {culto.Nome_Evento}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* VIEW MODE 1: REPERTOIRE DETAIL VIEW FOR SELECTED CULTO */}
      {viewMode === 'detail' && (!currentCulto ? (
        <div className="text-center py-12 bg-surface rounded-2xl border border-line/80 p-6 space-y-3">
          <Calendar className="w-10 h-10 text-fg-faint mx-auto" />
          <div>
            <h3 className="text-sm font-bold text-fg">Nenhum culto agendado</h3>
            <p className="text-xs text-fg-muted">
              Agende um novo culto ou evento para montar repertórios e acionar o Modo Palco.
            </p>
          </div>
          <button
            onClick={onOpenNewCultoModal}
            className="py-2.5 px-4 rounded-xl bg-brand text-slate-950 font-black text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Agendar Primeiro Culto</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Culto Banner with HIGH VISIBILITY DATE & TIME */}
          {(() => {
            const dateInfo = parseCultoDate(currentCulto.Data);
            return (
              <div className="bg-surface border border-line/80 rounded-3xl p-5 space-y-4 shadow-xl relative overflow-hidden">
                {/* Top Date Highlight Banner */}
                <div className="bg-surface-hover border border-brand/40 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    {/* Calendar Square Badge */}
                    <div className="bg-brand text-slate-950 font-black px-3.5 py-2 rounded-2xl text-center shrink-0 shadow-lg">
                      <span className="text-[10px] uppercase tracking-wider block font-black opacity-90">
                        {dateInfo.dayOfWeek}
                      </span>
                      <span className="text-2xl leading-none font-black block">
                        {dateInfo.day}
                      </span>
                      <span className="text-[10px] uppercase font-bold block">
                        {dateInfo.month}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-brand-ink" />
                        <span className="text-sm sm:text-base font-extrabold text-fg tracking-tight">
                          {dateInfo.fullTitle}
                        </span>
                      </div>

                      <h3 className="text-lg font-black text-brand-ink tracking-tight mt-0.5">
                        {currentCulto.Nome_Evento}
                      </h3>
                    </div>
                  </div>

                  {/* Actions & Status */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <span
                      className={`text-[10px] font-black px-2.5 py-1 rounded-xl border ${
                        currentCulto.Status === 'Confirmado'
                          ? 'bg-emerald-950 text-emerald-400 border-emerald-500/30'
                          : currentCulto.Status === 'Concluído'
                          ? 'bg-inset text-fg-muted border-line-strong'
                          : 'bg-teal-950/60 text-teal-400 border-teal-500/30'
                      }`}
                    >
                      {currentCulto.Status || 'Em Preparação'}
                    </span>

                    <button
                      id="stage-mode-service-button"
                      onClick={() => onOpenStageMode(currentCulto)}
                      className="py-2.5 px-3.5 rounded-xl bg-brand hover:bg-brand-hover text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg active:scale-95 transition-all"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      <span>Modo Palco</span>
                    </button>

                    <button
                      onClick={() => handleOpenEditModal(currentCulto)}
                      className="p-2.5 rounded-xl text-fg-soft bg-surface-hover hover:text-brand-ink hover:bg-chip border border-line-strong transition-colors"
                      title="Editar Culto"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        setCultoToDelete({ id: currentCulto.ID, name: currentCulto.Nome_Evento });
                      }}
                      className="p-2.5 rounded-xl text-fg-muted bg-surface-hover hover:text-red-400 hover:bg-red-950/40 border border-line-strong transition-colors"
                      title="Excluir Culto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {currentCulto.Observacoes && (
                  <p className="text-xs text-fg-soft bg-canvas p-3 rounded-xl border border-line/80 leading-relaxed">
                    <span className="font-bold text-brand-ink block text-[10px] uppercase mb-0.5">
                      Observações para o Louvor:
                    </span>
                    {currentCulto.Observacoes}
                  </p>
                )}

                <EscalaCulto culto={currentCulto} onDataChanged={onDataChanged} />
              </div>
            );
          })()}

          {/* Setlist Header */}
          <div className="flex items-center justify-between pt-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-fg-muted flex items-center gap-1.5">
              <Music2 className="w-3.5 h-3.5 text-brand-ink" />
              Repertório ({currentSetlist.length} Músicas)
            </h3>

            <div className="flex items-center gap-2">
              {onNavigate && (
                <button
                  onClick={() => onNavigate('biblioteca')}
                  className="py-1.5 px-3 rounded-xl bg-canvas hover:bg-surface-hover text-fg-soft hover:text-fg text-xs font-bold flex items-center gap-1 border border-line transition-all"
                  title="Ir para Biblioteca de Músicas"
                >
                  <Music2 className="w-3.5 h-3.5 text-fg-muted" />
                  <span className="hidden sm:inline">Biblioteca</span>
                </button>
              )}

              {currentSetlist.length > 0 && (
                <button
                  onClick={handleShare}
                  className="py-1.5 px-3 rounded-xl bg-canvas hover:bg-surface-hover text-fg-soft hover:text-fg text-xs font-bold flex items-center gap-1 border border-line transition-all"
                  title="Mensagem do repertório para o WhatsApp"
                >
                  <Share2 className="w-3.5 h-3.5 text-brand-ink" />
                  <span>Enviar</span>
                </button>
              )}

              <button
                id="add-song-to-setlist-button"
                onClick={() => { setSongPickerQuery(""); setShowAddSongModal(true); }}
                className="py-1.5 px-3 rounded-xl bg-brand/10 text-brand-ink hover:bg-brand/20 text-xs font-bold flex items-center gap-1 border border-brand/30 transition-all active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar Música</span>
              </button>
            </div>
          </div>

          {/* Setlist Items */}
          {currentSetlist.length === 0 ? (
            <div className="text-center py-10 bg-surface rounded-2xl border border-line/80 p-4 space-y-3">
              <Music2 className="w-8 h-8 text-fg-faint mx-auto" />
              <p className="text-xs text-fg-muted">
                Nenhuma música no repertório deste culto.
              </p>
              <button
                onClick={() => { setSongPickerQuery(""); setShowAddSongModal(true); }}
                className="py-2 px-3.5 rounded-xl bg-brand text-slate-950 font-bold text-xs inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar Músicas</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {currentSetlist.map((rep, index) => {
                const versao = versoes.find((v) => v.ID === rep.ID_Versao);
                const musica = versao ? musicas.find((m) => m.ID === versao.ID_Musica) : undefined;

                return (
                  <div
                    key={rep.ID}
                    className="bg-surface border border-line/80 hover:border-line-strong rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-sm transition-all"
                  >
                    <div
                      onClick={() => musica && onSelectSong?.(musica, { versaoId: rep.ID_Versao, tom: rep.Tom_Culto })}
                      className={`flex items-center gap-3 min-w-0 flex-1 ${musica ? 'cursor-pointer group' : ''}`}
                      title={musica ? 'Clique para abrir detalhes, cifra e observações' : ''}
                    >
                      <div className="w-7 h-7 rounded-lg bg-brand/10 text-brand-ink font-black text-xs flex items-center justify-center shrink-0 border border-brand/20 group-hover:scale-105 transition-transform">
                        {index + 1}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-xs font-bold text-fg truncate group-hover:text-brand-ink transition-colors flex items-center gap-1">
                            <span>{musica?.Nome || 'Música'}</span>
                            {musica && (
                              <ExternalLink className="w-3 h-3 text-brand-ink opacity-0 group-hover:opacity-100 transition-opacity" />
                            )}
                          </h4>
                          {versao && (
                            <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-canvas text-amber-400 border border-line">
                              Tom {formatKeyDisplay(rep.Tom_Culto || versao.Tom, versao.Modo)}
                              {rep.Tom_Culto && rep.Tom_Culto !== versao.Tom && (
                                <span className="text-fg-subtle font-medium"> (orig. {formatKeyDisplay(versao.Tom, versao.Modo)})</span>
                              )}
                            </span>
                          )}
                          {versao && (
                            <select
                              value={rep.Tom_Culto || ''}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => storage.setRepertorioTom(rep.ID, e.target.value)}
                              className="text-[10px] font-bold rounded bg-canvas text-fg-soft border border-line px-1 py-0.5"
                              title="Tom cantado neste culto (a música continua salva no tom original)"
                            >
                              <option value="">Tom do culto: original</option>
                              {ALL_KEYS.map((k) => (
                                <option key={k} value={k}>{formatKeyDisplay(k, versao.Modo)}</option>
                              ))}
                            </select>
                          )}
                          <select
                            value={rep.Ensaio || ''}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => storage.setRepertorioEnsaio(rep.ID, e.target.value as NonNullable<RepertorioItem['Ensaio']>)}
                            className={`text-[10px] font-bold rounded bg-canvas border border-line px-1 py-0.5 ${
                              rep.Ensaio === 'verde' ? 'text-emerald-400' : rep.Ensaio === 'amarelo' ? 'text-amber-400' : rep.Ensaio === 'vermelho' ? 'text-red-400' : 'text-fg-muted'
                            }`}
                            title="Status de ensaio"
                          >
                            <option value="">Ensaio: sem status</option>
                            <option value="vermelho">Precisa ensaiar</option>
                            <option value="amarelo">Quase</option>
                            <option value="verde">Pronta</option>
                          </select>
                          {versao?.BPM && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-canvas text-fg-soft border border-line">
                              {versao.BPM} BPM
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-fg-muted truncate">
                          {musica?.Artista} • {versao?.Nome_Versao}
                        </p>

                        {/* Last Played Badge on Card */}
                        {versao && (() => {
                          const lp = getLastPlayedInfo(versao.ID, cultos, repertorio, storage.getHistorico(), versoes);
                          if (lp.daysAgo === undefined) return null;
                          return (
                            <span className="text-[10px] font-medium text-fg-muted flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3 text-brand-ink" />
                              {lp.formattedBadge}
                            </span>
                          );
                        })()}

                        {rep.Dirigente && (
                          <span className="text-[10px] text-fg-muted flex items-center gap-1 mt-0.5">
                            <User className="w-3 h-3 text-brand-ink" />
                            Ministro: {rep.Dirigente}
                          </span>
                        )}

                        {rep.Observacao_Culto && (
                          <span className="text-[10px] text-brand-ink italic block mt-0.5">
                            Obs: {rep.Observacao_Culto}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Reorder, Details and Delete Controls */}
                    <div className="flex items-center gap-1 shrink-0">
                      {musica && (
                        <button
                          onClick={() => onSelectSong?.(musica, { versaoId: rep.ID_Versao, tom: rep.Tom_Culto })}
                          className="p-1.5 rounded-lg bg-canvas hover:bg-brand/20 text-fg-soft hover:text-brand-ink border border-line transition-colors flex items-center gap-1"
                          title="Ver Cifra e Detalhes da Música"
                        >
                          <FileText className="w-3.5 h-3.5 text-brand-ink" />
                          <span className="hidden sm:inline text-[10px] font-bold">Cifra</span>
                        </button>
                      )}
                      <button
                        onClick={() => handleMove(index, 'up')}
                        disabled={index === 0}
                        className="p-1.5 rounded-lg bg-canvas text-fg-muted hover:text-fg border border-line disabled:opacity-30"
                        title="Mover para cima"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMove(index, 'down')}
                        disabled={index === currentSetlist.length - 1}
                        className="p-1.5 rounded-lg bg-canvas text-fg-muted hover:text-fg border border-line disabled:opacity-30"
                        title="Mover para baixo"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleRemoveSong(rep.ID)}
                        className="p-1.5 rounded-lg text-red-400 hover:bg-red-950/50 border border-line"
                        title="Remover do Repertório"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}

      {/* VIEW MODE 2: ALL CULTOS GRID/QUADRADINHOS (Easy for 10-20+ Cultos) */}
      {viewMode === 'list' && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between text-xs text-fg-muted font-medium">
            <span>Exibindo {filteredCultos.length} cultos agendados:</span>
          </div>

          {filteredCultos.length === 0 ? (
            <div className="text-center py-12 bg-surface rounded-2xl border border-line p-6 space-y-3">
              <Calendar className="w-8 h-8 text-fg-faint mx-auto" />
              <p className="text-xs text-fg-muted">Nenhum culto encontrado com o termo buscado.</p>
              <button
                onClick={onOpenNewCultoModal}
                className="py-2 px-3.5 rounded-xl bg-brand text-slate-950 font-bold text-xs inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Cadastrar Culto</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredCultos.map((culto) => {
                const songsCount = repertorio.filter((r) => r.ID_Culto === culto.ID).length;
                const isSelected = currentCulto && currentCulto.ID === culto.ID;
                const dateInfo = parseCultoDate(culto.Data);

                return (
                  <div
                    key={culto.ID}
                    className={`bg-surface border rounded-2xl p-4 transition-all shadow-md flex flex-col justify-between space-y-3 ${
                      isSelected ? 'border-brand ring-1 ring-brand' : 'border-line/80 hover:border-line-strong'
                    }`}
                  >
                    <div>
                      {/* Prominent Date Banner Header inside Card */}
                      <div className="bg-surface-hover border border-line rounded-xl p-2.5 flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <div className="bg-brand text-slate-950 font-black px-2 py-0.5 rounded-lg text-xs">
                            {dateInfo.dayOfWeek} {dateInfo.day}/{dateInfo.month}
                          </div>
                          <span className="text-xs font-bold text-fg flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-brand-ink" />
                            {dateInfo.time}
                          </span>
                        </div>

                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded border ${
                            culto.Status === 'Confirmado'
                              ? 'bg-emerald-950 text-emerald-400 border-emerald-500/30'
                              : culto.Status === 'Concluído'
                              ? 'bg-inset text-fg-muted border-line-strong'
                              : 'bg-teal-950/60 text-teal-400 border-teal-500/30'
                          }`}
                        >
                          {culto.Status || 'Em Preparação'}
                        </span>
                      </div>

                      <h4 className="text-sm font-extrabold text-fg leading-snug">
                        {culto.Nome_Evento}
                      </h4>

                      <div className="text-xs text-brand-ink font-bold mt-1">
                        {dateInfo.fullTitle}
                      </div>

                      {culto.Observacoes && (
                        <p className="text-[11px] text-fg-muted line-clamp-2 mt-2 bg-canvas p-2 rounded-lg border border-line/80">
                          {culto.Observacoes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-line/60">
                      <button
                        onClick={() => {
                          setSelectedCultoId(culto.ID);
                          setViewMode('detail');
                        }}
                        className="py-1.5 px-3 rounded-xl bg-surface-hover hover:bg-chip text-fg font-bold text-xs flex items-center gap-1 border border-line-strong"
                      >
                        <Music2 className="w-3.5 h-3.5 text-brand-ink" />
                        <span>Ver Repertório ({songsCount})</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onOpenStageMode(culto)}
                          className="py-1.5 px-3 rounded-xl bg-brand text-slate-950 font-black text-xs flex items-center gap-1 shadow"
                        >
                          <Play className="w-3 h-3 fill-slate-950" />
                          <span>Palco</span>
                        </button>

                        <button
                          onClick={() => handleOpenEditModal(culto)}
                          className="p-1.5 rounded-xl bg-surface-hover text-fg-soft hover:text-brand-ink border border-line-strong"
                          title="Editar Culto"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => setCultoToDelete({ id: culto.ID, name: culto.Nome_Evento })}
                          className="p-1.5 rounded-xl bg-surface-hover text-fg-muted hover:text-red-400 border border-line-strong"
                          title="Excluir Culto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* EDIT CULTO MODAL */}
      {showEditCultoModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-line w-full max-w-md rounded-2xl p-5 space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between pb-2 border-b border-line">
              <h3 className="text-sm font-extrabold text-fg flex items-center gap-2">
                <Edit className="w-4 h-4 text-brand-ink" />
                Editar Culto / Evento
              </h3>
              <button
                onClick={() => setShowEditCultoModal(false)}
                className="text-fg-muted hover:text-fg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditCulto} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-fg-soft block mb-1">
                  Nome do Evento / Culto *
                </label>
                <input
                  type="text"
                  value={editCultoName}
                  onChange={(e) => setEditCultoName(e.target.value)}
                  placeholder="ex: Culto de Domingo - Celebração"
                  className="w-full bg-canvas border border-line rounded-xl p-3 text-xs text-fg focus:outline-none focus:border-brand"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-fg-soft block mb-1">
                  Data e Hora do Evento
                </label>
                <input
                  type="datetime-local"
                  value={editCultoData}
                  onChange={(e) => setEditCultoData(e.target.value)}
                  className="w-full bg-canvas border border-line rounded-xl p-3 text-xs text-fg focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-fg-soft block mb-1">
                  Status
                </label>
                <select
                  value={editCultoStatus}
                  onChange={(e) => setEditCultoStatus(e.target.value as any)}
                  className="w-full bg-canvas border border-line rounded-xl p-3 text-xs text-fg focus:outline-none focus:border-brand"
                >
                  <option value="Em Preparação">Em Preparação</option>
                  <option value="Confirmado">Confirmado</option>
                  <option value="Concluído">Concluído</option>
                  <option value="Cancelado">Cancelado</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-fg-soft block mb-1">
                  Observações
                </label>
                <textarea
                  value={editCultoObs}
                  onChange={(e) => setEditCultoObs(e.target.value)}
                  placeholder="Instruções para os músicos, dirigente, observações..."
                  className="w-full bg-canvas border border-line rounded-xl p-3 text-xs text-fg h-20 focus:outline-none focus:border-brand"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setShowEditCultoModal(false)}
                  className="px-3 py-2 rounded-xl text-xs text-fg-muted hover:text-fg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-brand text-slate-950 font-black text-xs shadow-md"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD SONG TO SETLIST MODAL */}
      {showAddSongModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-line w-full max-w-md rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-line">
              <h3 className="text-sm font-bold text-fg">
                Adicionar Música ao Repertório
              </h3>
              <button
                onClick={() => { setTomToAdd(''); setShowAddSongModal(false); }}
                className="text-fg-muted hover:text-fg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSongToSetlist} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-fg-soft block mb-1">
                  Selecione a Versão da Música *
                </label>
                <input
                  type="text"
                  value={songPickerQuery}
                  onChange={(e) => setSongPickerQuery(e.target.value)}
                  placeholder="Buscar por nome, artista ou trecho da letra..."
                  className="w-full bg-canvas border border-line rounded-xl p-3 mb-2 text-xs text-fg placeholder-fg-subtle focus:outline-none focus:border-brand"
                />
                <select
                  value={selectedVersaoIdToAdd}
                  onChange={(e) => { setSelectedVersaoIdToAdd(e.target.value); setTomToAdd(tomDe(e.target.value, dirigenteToAdd)); }}
                  className="w-full bg-canvas border border-line rounded-xl p-3 text-xs text-fg focus:outline-none focus:border-brand"
                  required
                >
                  <option value="">-- Escolha uma versão --</option>
                  {sortMusicasAZ(musicas).flatMap((m) => {
                    const mv = versoes.filter((v) => v.ID_Musica === m.ID);
                    // a versão já escolhida fica na lista mesmo se a busca não bater
                    return matchMusica(m, mv, songPickerQuery) ? mv : mv.filter((v) => v.ID === selectedVersaoIdToAdd);
                  }).map((v) => {
                    const m = musicas.find((item) => item.ID === v.ID_Musica);
                    const lastPlayed = getLastPlayedInfo(v.ID, cultos, repertorio, storage.getHistorico(), versoes);
                    const flag = lastPlayed.isRecent ? ' ⚠️ (Tocada Recentemente)' : '';
                    return (
                      <option key={v.ID} value={v.ID}>
                        {m?.Nome} ({m?.Artista}) - {v.Nome_Versao} [Tom {formatKeyDisplay(v.Tom, v.Modo)}]{flag}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Informative Alert for Last Played */}
              {selectedVersaoIdToAdd && (() => {
                const lastPlayed = getLastPlayedInfo(
                  selectedVersaoIdToAdd,
                  cultos,
                  repertorio,
                  storage.getHistorico(),
                  versoes
                );
                return (
                  <div
                    className={`p-3 rounded-xl border text-xs leading-relaxed transition-all ${
                      lastPlayed.isRecent
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        : 'bg-canvas border-line text-fg-soft'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {lastPlayed.isRecent ? (
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      ) : (
                        <Clock className="w-4 h-4 text-brand-ink shrink-0 mt-0.5" />
                      )}
                      <div>
                        <strong className="block font-bold">
                          {lastPlayed.isRecent ? '⚠️ Alerta de Repetição' : 'Informação de Repertório'}
                        </strong>
                        <span className="text-[11px]">
                          Última execução: <strong>{lastPlayed.formattedBadge}</strong>
                          {lastPlayed.lastCultoName ? ` no ${lastPlayed.lastCultoName}` : ''}.
                        </span>
                        {lastPlayed.isRecent && (
                          <span className="block text-[10px] text-amber-400/80 mt-1 italic">
                            Dica: Esta música foi tocada recentemente. Você pode adicioná-la normalmente se desejar.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {selectedVersaoIdToAdd && (() => {
                const quemCantou = tomPorMinistro(selectedVersaoIdToAdd, cultos, repertorio, versoes);
                if (quemCantou.length === 0) return null;
                return (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-fg-muted">
                    <span className="font-bold">Já cantaram:</span>
                    {quemCantou.map((q) => (
                      <button
                        key={q.ministro}
                        type="button"
                        onClick={() => { setDirigenteToAdd(q.ministro); setTomToAdd(q.tom); }}
                        aria-pressed={dirigenteToAdd === q.ministro && tomToAdd === q.tom}
                        className="rounded-lg border border-line bg-canvas px-2 py-1 font-bold text-fg-soft aria-pressed:border-brand aria-pressed:text-brand-ink"
                        title={`Última vez em ${q.data}`}
                      >
                        {q.ministro} em {q.tomFormatado}
                      </button>
                    ))}
                    {tomToAdd && <span className="w-full">Vai entrar no culto em {tomToAdd}.</span>}
                  </div>
                );
              })()}

              <div>
                <label className="text-xs font-bold text-fg-soft block mb-1">
                  Ministro / Dirigente do Louvor
                </label>
                <input
                  type="text"
                  value={dirigenteToAdd}
                  onChange={(e) => { setDirigenteToAdd(e.target.value); setTomToAdd(tomDe(selectedVersaoIdToAdd, e.target.value)); }}
                  placeholder="ex: Davi Silva"
                  className="w-full bg-canvas border border-line rounded-xl p-3 text-xs text-fg placeholder-fg-subtle focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-fg-soft block mb-1">
                  Observações para este Culto
                </label>
                <input
                  type="text"
                  value={obsToAdd}
                  onChange={(e) => setObsToAdd(e.target.value)}
                  placeholder="ex: Iniciar em tom menor suave"
                  className="w-full bg-canvas border border-line rounded-xl p-3 text-xs text-fg placeholder-fg-subtle focus:outline-none focus:border-brand"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setShowAddSongModal(false)}
                  className="px-3 py-2 rounded-xl text-xs text-fg-muted hover:text-fg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-brand text-slate-950 font-black text-xs shadow-md"
                >
                  Adicionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Confirm Delete Culto Modal */}
      <ConfirmModal
        isOpen={!!cultoToDelete}
        title="Excluir Culto"
        message={`Tem certeza que deseja excluir o culto "${cultoToDelete?.name}"? Esta ação removerá a escala do evento.`}
        confirmText="Sim, Excluir"
        onConfirm={() => {
          if (cultoToDelete) {
            storage.deleteCulto(cultoToDelete.id);
            onDataChanged();
            showToast('Culto excluído com sucesso!', 'success');
            setCultoToDelete(null);
          }
        }}
        onClose={() => setCultoToDelete(null)}
      />
    </div>
  );
};
