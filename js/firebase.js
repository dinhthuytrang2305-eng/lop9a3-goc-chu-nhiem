// Kết nối Firebase (Web SDK bản modular, tải trực tiếp từ CDN gstatic – không cần bước build).
// Chỉ dùng Authentication + Cloud Firestore (gói Spark miễn phí).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  getAuth, initializeAuth, inMemoryPersistence, browserLocalPersistence, browserSessionPersistence,
  setPersistence, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult,
  GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithCredential, signOut, connectAuthEmulator, deleteUser
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  getFirestore, connectFirestoreEmulator, collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc,
  deleteDoc, query, where, orderBy, limit, onSnapshot, serverTimestamp, writeBatch, runTransaction,
  increment, deleteField, Timestamp, FieldPath, documentId, getCountFromServer
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig, isConfigured } from './config.js';

const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
/** Chế độ giả lập (Firebase Emulator) chỉ bật khi chạy trên máy với ?emulator trên địa chỉ. */
export const USE_EMULATOR = LOCAL && (new URLSearchParams(location.search).has('emulator') ||
  sessionStorage.getItem('useEmulator') === '1');
if (USE_EMULATOR) sessionStorage.setItem('useEmulator', '1');

const DEMO_CONFIG = { apiKey: 'demo-key', authDomain: 'localhost', projectId: 'demo-lop9a3', appId: 'demo-app' };
export const ready = USE_EMULATOR || isConfigured();
const cfg = USE_EMULATOR ? DEMO_CONFIG : firebaseConfig; // chạy thử thì không bao giờ dùng dự án thật

export const app = ready ? initializeApp(cfg) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

if (USE_EMULATOR && app) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

let secondary = null;
/**
 * Auth của "app phụ": dùng để tạo tài khoản học sinh/phụ huynh
 * mà không làm GVCN bị đăng xuất khỏi app chính.
 */
export function secondaryAuth() {
  if (!secondary) {
    const app2 = initializeApp(cfg, 'secondary');
    secondary = initializeAuth(app2, { persistence: inMemoryPersistence });
    if (USE_EMULATOR) connectAuthEmulator(secondary, 'http://127.0.0.1:9099', { disableWarnings: true });
  }
  return secondary;
}

export {
  onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithCredential, signOut, setPersistence, deleteUser,
  browserLocalPersistence, browserSessionPersistence,
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, query, where, orderBy, limit,
  onSnapshot, serverTimestamp, writeBatch, runTransaction, increment, deleteField, Timestamp, FieldPath,
  documentId, getCountFromServer
};
