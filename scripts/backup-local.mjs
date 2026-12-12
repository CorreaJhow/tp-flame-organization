/**
 * Backup do Firestore em um arquivo JSON local. Só lê: não grava nada no
 * Firestore nem em serviço externo. O plano gratuito não tem backup nativo.
 *
 * Uso: node scripts/backup-local.mjs [pasta-de-saida]   (padrão: backups/, fora do git)
 * Credenciais: MIGRACAO_EMAIL / MIGRACAO_SENHA no ambiente ou no .env.local.
 *
 * O arquivo tem dados pessoais da equipe: nunca commitar neste repositório.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

const COLECOES = ['musicas', 'versoes', 'arquivos', 'notas', 'cultos', 'repertorio', 'integrantes', 'historico', 'logs', 'config'];

const env = {};
for (const linha of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split(/\r?\n/)) {
  const m = linha.match(/^([A-Z_]+)=(?:"([^"]*)"|(.*))$/);
  if (m) env[m[1]] = m[2] ?? m[3] ?? '';
}
const ler = (nome) => process.env[nome] || env[nome];

async function main() {
  if (!ler('MIGRACAO_EMAIL') || !ler('MIGRACAO_SENHA')) throw new Error('Faltam MIGRACAO_EMAIL e/ou MIGRACAO_SENHA.');
  const app = initializeApp({
    apiKey: ler('VITE_FIREBASE_API_KEY'),
    authDomain: ler('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: ler('VITE_FIREBASE_PROJECT_ID'),
    appId: ler('VITE_FIREBASE_APP_ID')
  });
  await signInWithEmailAndPassword(getAuth(app), ler('MIGRACAO_EMAIL'), ler('MIGRACAO_SENHA'));
  const db = getFirestore(app);

  // Inclui os excluídos (soft delete): backup guarda tudo.
  const dados = {};
  for (const nome of COLECOES) {
    dados[nome] = (await getDocs(collection(db, nome))).docs.map((d) => ({ _id: d.id, ...d.data() }));
    console.log(`${nome.padEnd(12)} ${dados[nome].length}`);
  }

  const pasta = resolve(process.argv[2] || 'backups');
  mkdirSync(pasta, { recursive: true });
  const arquivo = join(pasta, `firestore-${new Date().toISOString().slice(0, 10)}.json`);
  writeFileSync(arquivo, JSON.stringify({ geradoEm: new Date().toISOString(), dados }, null, 1));
  console.log(`backup: ${arquivo}`);
}

main()
  .then(() => process.exit(0)) // o SDK mantém a conexão aberta
  .catch((err) => {
    console.error('ERRO:', err.message || err);
    process.exit(1);
  });
