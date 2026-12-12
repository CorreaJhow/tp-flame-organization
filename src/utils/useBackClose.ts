import { useEffect, useRef } from 'react';

/** Faz o botão/gesto "voltar" do celular fechar a tela cheia em vez de sair do app. */
export function useBackClose(onClose: () => void) {
  const fechar = useRef(onClose);
  fechar.current = onClose;
  const montado = useRef(false);

  useEffect(() => {
    montado.current = true;
    if (!window.history.state?.telaCheia) window.history.pushState({ telaCheia: true }, '');
    const voltar = () => fechar.current();
    window.addEventListener('popstate', voltar);
    return () => {
      montado.current = false;
      window.removeEventListener('popstate', voltar);
      // Fechou pelo botão da tela: tira a entrada do histórico. Adiado porque o
      // StrictMode desmonta e monta de novo na mesma hora.
      setTimeout(() => {
        if (!montado.current && window.history.state?.telaCheia) window.history.back();
      });
    };
  }, []);
}
