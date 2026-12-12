import React from 'react';

/** No palco, tela branca é o pior caso: mostra um botão pra recarregar. */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { quebrou: boolean }> {
  state = { quebrou: false };

  static getDerivedStateFromError() {
    return { quebrou: true };
  }

  render() {
    if (!this.state.quebrou) return this.props.children;
    return (
      <div className="min-h-screen bg-canvas text-fg flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-sm text-fg-muted">Algo deu errado. Os dados salvos continuam no aparelho.</p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-3 rounded-xl bg-brand text-slate-950 font-black text-sm"
        >
          Recarregar o app
        </button>
      </div>
    );
  }
}
