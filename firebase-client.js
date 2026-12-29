import { getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js';
import {
    createUserWithEmailAndPassword,
    getAuth,
    onAuthStateChanged,
    sendEmailVerification,
    signInWithEmailAndPassword,
    signOut,
    updateProfile
} from 'https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js';
import {
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    getFirestore,
    setDoc
} from 'https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyCR208qqF8-OP_BWyBTY-4RWXo226ZeJqw",
  authDomain: "fireflyfuelanalysis-29d40.firebaseapp.com",
  projectId: "fireflyfuelanalysis-29d40",
  storageBucket: "fireflyfuelanalysis-29d40.firebasestorage.app",
  messagingSenderId: "1030433406267",
  appId: "1:1030433406267:web:591f1d47665eb4c5328b1e"
};

const existingApp = getApps().find(app => app.options.projectId === firebaseConfig.projectId);
const app = existingApp || initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

window.firebaseClient = {
    app,
    auth,
    db,
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    sendEmailVerification,
    signInWithEmailAndPassword,
    signOut,
    updateProfile
};

window.db = db;
window.collection = collection;
window.doc = doc;
window.setDoc = setDoc;
window.getDoc = getDoc;
window.getDocs = getDocs;
window.deleteDoc = deleteDoc;
