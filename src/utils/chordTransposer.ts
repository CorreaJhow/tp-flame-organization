// Utility to transpose musical keys and chords in text
const CHROMATIC_SCALE_SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const CHROMATIC_SCALE_FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const KEY_MAPPINGS: Record<string, number> = {
  'C': 0, 'C#': 1, 'Db': 1,
  'D': 2, 'D#': 3, 'Eb': 3,
  'E': 4,
  'F': 5, 'F#': 6, 'Gb': 6,
  'G': 7, 'G#': 8, 'Ab': 8,
  'A': 9, 'A#': 10, 'Bb': 10,
  'B': 11
};

export const ALL_KEYS = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'];

// Tons que se escrevem com bemol: Db, Eb, F, Ab, Bb (e os relativos menores).
const PITCH_COM_BEMOL = [1, 3, 5, 8, 10];

/** Grafia do tom de destino ao transpor; `undefined` mantém a regra por acorde. */
export function usaBemol(tom: string, modo: 'Maior' | 'Menor' | undefined, semitones: number): boolean | undefined {
  const base = KEY_MAPPINGS[(tom || '').trim()];
  if (base === undefined || semitones % 12 === 0) return undefined;
  const destino = (base + (semitones % 12) + 12 + (modo === 'Menor' ? 3 : 0)) % 12;
  return PITCH_COM_BEMOL.includes(destino);
}

export function getNextKey(currentKey: string, semitones: number, bemol?: boolean): string {
  const safeKey = typeof currentKey === 'string' ? currentKey : String(currentKey || 'C');
  const normalizedKey = safeKey.trim();
  const baseIndex = KEY_MAPPINGS[normalizedKey] ?? 0;
  let newIndex = (baseIndex + semitones) % 12;
  if (newIndex < 0) newIndex += 12;

  // Use flats for flat keys, sharps for sharp keys
  if (bemol ?? normalizedKey.includes('b')) {
    return CHROMATIC_SCALE_FLATS[newIndex];
  }
  return CHROMATIC_SCALE_SHARPS[newIndex];
}

/** Semitons de `from` até `to` (0 se algum tom for desconhecido/vazio). */
export function keyOffset(from: string, to?: string): number {
  const a = KEY_MAPPINGS[(from || '').trim()];
  const b = KEY_MAPPINGS[(to || '').trim()];
  return a === undefined || b === undefined ? 0 : (b - a + 12) % 12;
}

// Simple chord transposer inside lyrics lines bracketed or inline
export function transposeChord(chord: string, semitones: number, bemol?: boolean): string {
  if (!chord || semitones === 0) return typeof chord === 'string' ? chord : String(chord || '');
  const safeChord = typeof chord === 'string' ? chord : String(chord);

  // Handle slashed chords e.g. D/F#
  if (safeChord.includes('/')) {
    const parts = safeChord.split('/');
    return parts.map(part => transposeChord(part.trim(), semitones, bemol)).join('/');
  }

  // Regex to match root note + optional sharp/flat
  const regex = /^([A-G][#b]?)(.*)$/;
  const match = safeChord.match(regex);
  if (!match) return safeChord;

  const root = match[1];
  const extension = match[2];

  const newRoot = getNextKey(root, semitones, bemol);
  return newRoot + extension;
}

/**
 * Formata o tom para exibição, incluindo o "m" de menor quando aplicável.
 *
 * `Modo` é guardado separado da nota (nunca "Bm" como texto livre) porque a
 * transposição e o futuro campo harmônico operam sobre a tônica — a
 * qualidade (maior/menor) muda quais acordes são diatônicos naquele tom, não
 * qual é a nota. Este helper é o único lugar que junta os dois de volta para
 * mostrar na tela, para não haver dois jeitos diferentes de fazer isso.
 */
export function formatKeyDisplay(tom: string, modo: 'Maior' | 'Menor' | undefined, semitones: number = 0): string {
  const root = getNextKey(tom, semitones, usaBemol(tom, modo, semitones));
  return modo === 'Menor' ? `${root}m` : root;
}

export function transposeTextChords(text: string, semitones: number): string {
  if (!text || semitones === 0) return typeof text === 'string' ? text : String(text || '');
  const safeText = typeof text === 'string' ? text : String(text);

  // Replace chords in square brackets e.g. [G], [D/F#], [Em7] or standalone chord lines
  return safeText.replace(/\[([A-G][#b]?[^\]]*)\]/g, (_, chordInside) => {
    // Handle slashed chords e.g. D/F#
    const parts = String(chordInside).split('/');
    const transposedParts = parts.map((part: string) => transposeChord(part.trim(), semitones));
    return `[${transposedParts.join('/')}]`;
  });
}
