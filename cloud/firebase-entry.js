// Punto de entrada para empaquetar Firebase en un solo archivo (src/vendor/firebase.js).
// Regenerar con: npm run build:firebase
export { initializeApp, deleteApp } from 'firebase/app';
export {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
  createUserWithEmailAndPassword, updatePassword, reauthenticateWithCredential, EmailAuthProvider,
  connectAuthEmulator, setPersistence, browserLocalPersistence, inMemoryPersistence,
} from 'firebase/auth';
export {
  initializeFirestore, getFirestore, persistentLocalCache, persistentSingleTabManager, memoryLocalCache,
  connectFirestoreEmulator, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot,
  writeBatch, arrayUnion, arrayRemove, serverTimestamp, deleteField, runTransaction,
} from 'firebase/firestore';
