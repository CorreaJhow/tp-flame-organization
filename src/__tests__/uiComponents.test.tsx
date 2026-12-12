import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

// AdminView usa useAuth() (Fase 4) — precisa do Firebase Auth mockado pelo
// mesmo motivo do storage.test.ts: sem isso, tentaria conexão de verdade.
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn((_auth: any, cb: any) => {
    cb(null); // ninguém logado neste teste — AdminView não depende disso pra renderizar
    return () => {};
  }),
  signInWithPopup: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  sendEmailVerification: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signOut: vi.fn(),
  GoogleAuthProvider: vi.fn().mockImplementation(() => ({})),
  getAuth: vi.fn(() => ({}))
}));
vi.mock('firebase/firestore', () => ({
  initializeFirestore: vi.fn(() => ({})),
  persistentLocalCache: vi.fn(() => ({})),
  persistentMultipleTabManager: vi.fn(() => ({}))
}));
vi.mock('../services/firebase', () => ({
  db: {},
  auth: {},
  googleProvider: {}
}));

import { Header } from '../components/Header';
import { AdminView } from '../components/AdminView';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';

describe('4. Component & UI Interaction Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('4.1 Header should render the brand and trigger a sync when the sync control is used', () => {
    const handleSync = vi.fn();
    render(
      <ToastProvider>
        <AuthProvider>
          <Header
            onNavigateTab={() => {}}
            onSync={handleSync}
            isSyncing={false}
          />
        </AuthProvider>
      </ToastProvider>
    );

    expect(screen.getByText('TP FLAME')).toBeDefined();

    const syncBtn = screen.getByTitle('Verificar conexão com o banco de dados');
    fireEvent.click(syncBtn);
    expect(handleSync).toHaveBeenCalled();
  });

  it('4.2 AdminView abre direto, sem senha local (quem protege os dados são as regras do Firestore)', () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <AdminView
            onDataChanged={() => {}}
            totalMusicas={0}
            totalVersoes={0}
            totalCultos={0}
            totalIntegrantes={0}
          />
        </AuthProvider>
      </ToastProvider>
    );

    expect(screen.getByText('Verificar Conexão')).toBeDefined();
  });
});
