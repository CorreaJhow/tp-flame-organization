/**
 * Lixeira: exclusão no app só marca `Excluido_Em`. Aqui se lê o que foi
 * marcado e se desfaz a marca.
 */
import { collection, deleteField, doc, getDocs, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { quemEstaEditando } from './firestoreUtils';

export interface Apagado {
  ID: string;
  Excluido_Em?: string;
  [campo: string]: any;
}

export async function getApagadosFirestore(colecao: string): Promise<Apagado[]> {
  const snap = await getDocs(collection(db, colecao));
  return snap.docs.map((d) => d.data() as Apagado).filter((d) => d.Excluido_Em);
}

export async function restaurarFirestore(colecao: string, id: string): Promise<void> {
  await updateDoc(doc(db, colecao, id), {
    Excluido_Em: deleteField(),
    Atualizado_Em: new Date().toISOString(),
    Atualizado_Por: quemEstaEditando()
  });
}
