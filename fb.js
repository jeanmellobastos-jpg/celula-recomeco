// Conexão com o Firebase (banco de dados e login). Usado pelo app do líder e pela página dos membros.
// Estas chaves são públicas por natureza: quem protege os dados são as regras de segurança do Firestore.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInAnonymously, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut, linkWithPopup }
  from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp, deleteField }
  from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

const app = initializeApp({
  apiKey: 'AIzaSyCF3U3Oux8WjEmPSfO6an8aUbGweVLaQl8',
  authDomain: 'celula-recomeco-f1372.firebaseapp.com',
  projectId: 'celula-recomeco-f1372',
  storageBucket: 'celula-recomeco-f1372.firebasestorage.app',
  messagingSenderId: '610476630743',
  appId: '1:610476630743:web:700d4b76ce7083232f4692',
});
export const auth = getAuth(app);
let cache;
try { cache = persistentLocalCache({ tabManager: persistentMultipleTabManager() }); } catch (e) { cache = undefined; }
export const db = initializeFirestore(app, cache ? { localCache: cache } : {});

export function quandoLogar(fn) { return onAuthStateChanged(auth, fn); }
export async function entrarGoogle() {
  const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  try { return await signInWithPopup(auth, p); }
  catch (e) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code))
      return signInWithRedirect(auth, p);
    throw e;
  }
}
// transforma a conta de quem entrou só com código numa conta Google (mantém os checks)
export async function vincularGoogle() {
  const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  return linkWithPopup(auth.currentUser, p);
}
export const entrarAnonimo = () => signInAnonymously(auth);
export const sair = () => signOut(auth);

export { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp, deleteField };

/* Utilidades de devocional, iguais para líder e membros */
export function diaLiberado(dev, n, hojeIso) {
  if (dev.liberacao === 'todos') return true;
  const [y, m, d] = (dev.inicio || hojeIso).split('-').map(Number);
  const lib = new Date(y, m - 1, d + n - 1);
  const [hy, hm, hd] = hojeIso.split('-').map(Number);
  return new Date(hy, hm - 1, hd) >= lib;
}
export function diaDeHoje(dev, hojeIso) {
  const [y, m, d] = (dev.inicio || hojeIso).split('-').map(Number);
  const [hy, hm, hd] = hojeIso.split('-').map(Number);
  return Math.round((new Date(hy, hm - 1, hd) - new Date(y, m - 1, d)) / 864e5) + 1;
}
