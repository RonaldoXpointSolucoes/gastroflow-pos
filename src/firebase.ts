import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  signInWithEmailAndPassword as fbSignIn,
  createUserWithEmailAndPassword as fbCreateUser,
  signOut as fbSignOut,
  onAuthStateChanged as fbOnAuth,
  sendPasswordResetEmail as fbSendReset,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";
import { 
  getFirestore, 
  collection as fbCollection,
  doc as fbDoc,
  setDoc as fbSetDoc,
  addDoc as fbAddDoc,
  updateDoc as fbUpdateDoc,
  deleteDoc as fbDeleteDoc,
  query as fbQuery,
  where as fbWhere,
  onSnapshot as fbOnSnapshot,
  getDocs as fbGetDocs
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ""
};

// Inicialização direta do Firebase real
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);
export const usingMock = false;

// 1. Função de Autenticação - Login
export async function signInWithEmailAndPassword(authInstance: any, email: string, password: string): Promise<any> {
  return fbSignIn(authInstance, email, password);
}

// 2. Função de Autenticação - Registro (Criar Empresa e Usuário)
export async function createUserWithEmailAndPassword(authInstance: any, email: string, password: string): Promise<any> {
  return fbCreateUser(authInstance, email, password);
}

// 3. Função de Autenticação - Sair
export async function signOut(authInstance: any): Promise<void> {
  return fbSignOut(authInstance);
}

// 4. Função de Autenticação - Recuperar Senha
export async function sendPasswordResetEmail(authInstance: any, email: string): Promise<void> {
  return fbSendReset(authInstance, email);
}

// 5. Função de Autenticação - Google OAuth
export async function signInWithGoogle(authInstance: any): Promise<any> {
  const provider = new GoogleAuthProvider();
  return signInWithPopup(authInstance, provider);
}

// 6. Observador de Sessão
export function onAuthStateChanged(authInstance: any, callback: (user: any) => void): () => void {
  return fbOnAuth(authInstance, callback);
}

// 7. Coleções & Documentos
export function collection(dbInstance: any, path: string): any {
  return fbCollection(dbInstance, path);
}

export function doc(dbInstance: any, path: string, id?: string): any {
  return id ? fbDoc(dbInstance, path, id) : fbDoc(dbInstance, path);
}

// 8. Consultas (Query)
export function query(collectionRef: any, ...constraints: any[]): any {
  return fbQuery(collectionRef, ...constraints);
}

export function where(field: string, operator: string, value: any): any {
  return fbWhere(field, operator as any, value);
}

// 9. Gravar Documento (Completo)
export async function setDoc(docRef: any, data: any): Promise<void> {
  return fbSetDoc(docRef, data);
}

// 10. Adicionar Documento (Auto ID)
export async function addDoc(collectionRef: any, data: any): Promise<any> {
  return fbAddDoc(collectionRef, data);
}

// 11. Atualizar Documento (Campos parciais)
export async function updateDoc(docRef: any, data: any): Promise<void> {
  return fbUpdateDoc(docRef, data);
}

// 12. Deletar Documento
export async function deleteDoc(docRef: any): Promise<void> {
  return fbDeleteDoc(docRef);
}

// 13. Escuta em Tempo Real (onSnapshot)
export function onSnapshot(queryRef: any, callback: (snapshot: any) => void): () => void {
  return fbOnSnapshot(queryRef, (snapshot) => {
    const docs = snapshot.docs.map((doc: any) => ({
      id: doc.id,
      data: () => doc.data()
    }));
    callback({ docs, size: snapshot.size, empty: snapshot.empty });
  });
}

// 14. Obter Documentos uma vez
export async function getDocs(queryRef: any): Promise<any> {
  const snapshot = await fbGetDocs(queryRef);
  const docs = snapshot.docs.map((doc: any) => ({
    id: doc.id,
    data: () => doc.data()
  }));
  return { docs, size: snapshot.size, empty: snapshot.empty };
}
