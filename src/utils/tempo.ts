/** BPM a partir dos instantes (ms) de cada toque. Pausa maior que 2s recomeça a contagem. */
export function bpmDosToques(toques: number[]): number | undefined {
  let inicio = toques.length - 1;
  while (inicio > 0 && toques[inicio] - toques[inicio - 1] <= 2000) inicio--;
  const validos = toques.slice(Math.max(inicio, toques.length - 8));
  if (validos.length < 3) return undefined;
  const bpm = Math.round((60000 * (validos.length - 1)) / (validos[validos.length - 1] - validos[0]));
  return bpm >= 30 && bpm <= 300 ? bpm : undefined;
}
