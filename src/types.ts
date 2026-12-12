/**
 * Campos de auditoria gravados em toda mutacao (ver stampAudit em storage.ts).
 * Atualizado_Em e a base da resolucao de conflito planejada para a Fase 2.
 * Excluido_Em fica reservado para a lixeira (Fase 3).
 */
export interface Auditavel {
  Atualizado_Em?: string;
  Atualizado_Por?: string;
  Excluido_Em?: string;
}

export interface ConfigItem {
  Chave: string;
  Valor: string;
  Descricao: string;
}

export interface Musica extends Auditavel {
  ID: string;
  Nome: string;
  Artista: string;
  Categoria: string; // Adoração, Celebração, Oferta, Ceia, Avulsa, etc.
}

export interface Versao extends Auditavel {
  ID: string;
  ID_Musica: string;
  Nome_Versao: string; // ex: "Original (Morada)", "Acústico", "Ao Vivo"
  Tom: string; // C, Db, D, Eb, E, F, F#, G, Ab, A, Bb, B — sempre a nota, sem "m"
  // Ausente/'' em versões antigas (esquema v2 e anteriores) = tratar como Maior.
  // Guardado separado do Tom (em vez de "Bm" como texto) porque a transposição
  // e o futuro campo harmônico (I-ii-iii-IV-V-vi-vii°) operam sobre a tônica;
  // a qualidade (maior/menor) muda quais acordes são diatônicos, não a nota.
  Modo?: 'Maior' | 'Menor';
  BPM?: number; // e.g. 128
  Compasso?: string; // e.g. "4/4", "3/4", "6/8"
  Letra: string; // Letra com cifras ou estrutura em tags
  Estrutura: string; // ex: "Intro - V1 - C - V2 - C - B - Outro"
  Obs: string;
}

export interface Arquivo extends Auditavel {
  ID: string;
  ID_Versao: string;
  Tipo: 'Spotify' | 'PDF' | 'Cifra' | 'Youtube' | 'Drive' | 'Outro';
  URL: string;
  Nome?: string;
}

export interface Nota extends Auditavel {
  ID: string;
  ID_Versao: string;
  Instrumento: 'Violão' | 'Guitarra' | 'Teclado' | 'Baixo' | 'Bateria' | 'Vocal' | 'Som/Mídia' | 'Geral';
  Observacao: string;
  Autor?: string; // e.g. "Pedro (Baixo)", "Matheus (Guitarra)"
  Titulo?: string; // e.g. "Cifra com Inversões do Baixo", "Arranjo de Teclado"
  TipoNota?: 'cifra_personalizada' | 'nota_tecnica';
}

export interface Culto extends Auditavel {
  ID: string;
  Data: string; // YYYY-MM-DD THH:mm
  Nome_Evento: string; // ex: "Culto de Domingo - Noite", "Flame Night"
  Status: 'Em Preparação' | 'Confirmado' | 'Concluído' | 'Cancelado';
  Observacoes?: string;
  // Quem toca neste culto. Fica no próprio culto: não precisa de regra nova no Firestore.
  Escala?: { integranteId: string; funcao: string }[];
}

export interface RepertorioItem extends Auditavel {
  ID: string;
  ID_Culto: string;
  ID_Versao: string;
  Ordem: number;
  Dirigente?: string;
  Observacao_Culto?: string;
  // Tom em que a música foi cantada NESTE culto. Vazio/ausente = tom original da versão.
  Tom_Culto?: string;
  // Status de ensaio do grupo. Vazio/ausente = sem status.
  Ensaio?: '' | 'vermelho' | 'amarelo' | 'verde';
}

export interface Integrante extends Auditavel {
  ID: string;
  Nome: string;
  Funcao: string; // Vocal, Guitarra, Violão, Teclado, Baixo, Bateria, Mídia, Som
  Email: string;
  Telefone?: string;
  Ativo?: boolean;
  // Dias (AAAA-MM-DD) em que a pessoa não pode.
  Indisponivel?: string[];
}

export interface HistoricoItem extends Auditavel {
  ID: string;
  ID_Versao: string;
  // Registro manual pode não ter culto (repertório antigo, data aproximada).
  ID_Culto?: string;
  Data_Execucao: string;
  // Tom em que foi tocada. Vazio = tom original da versão.
  Tom_Tocado?: string;
  // Texto livre quando não há culto cadastrado.
  Evento?: string;
  Obs?: string;
}

export interface LogItem {
  ID: string;
  Data: string;
  Usuario: string;
  Acao: string;
  Registro_Afetado: string;
}

export type ViewTab = 'inicio' | 'biblioteca' | 'cultos' | 'mais' | 'integrantes' | 'historico' | 'admin';
