/**
 * Clique do metrônomo pelo Web Audio. Os cliques são agendados no relógio do
 * áudio, um pouco à frente, para o tempo não variar quando a tela engasga.
 * O AudioContext vem de fora: o iPhone só o libera dentro de um toque.
 */
export function iniciarMetronomo(ctx: AudioContext, bpm: number, batidas = 4): () => void {
  const intervalo = 60 / bpm;
  let proximo = ctx.currentTime + 0.05;
  let n = 0;
  const agendar = () => {
    while (proximo < ctx.currentTime + 0.1) {
      const osc = ctx.createOscillator();
      const ganho = ctx.createGain();
      osc.frequency.value = n % batidas === 0 ? 1500 : 1000; // acento no primeiro tempo
      ganho.gain.setValueAtTime(0.6, proximo);
      ganho.gain.exponentialRampToValueAtTime(0.001, proximo + 0.05);
      osc.connect(ganho).connect(ctx.destination);
      osc.start(proximo);
      osc.stop(proximo + 0.06);
      proximo += intervalo;
      n++;
    }
  };
  agendar();
  const timer = setInterval(agendar, 25);
  return () => clearInterval(timer);
}
