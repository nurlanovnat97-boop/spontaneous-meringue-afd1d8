// Общий код: подключение к Firebase. Настройки берутся из firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, signInAnonymously, createUserWithEmailAndPassword, sendPasswordResetEmail, updatePassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot, serverTimestamp, getDocs, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { FIREBASE_CONFIG, SCHOOL_NAME } from "./firebase-config.js";

export const ready = !!(FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && !String(FIREBASE_CONFIG.apiKey).startsWith("ВСТАВЬ"));
export const app = ready ? initializeApp(FIREBASE_CONFIG) : null;
export const auth = ready ? getAuth(app) : null;
export const db = ready ? getFirestore(app) : null;
export { SCHOOL_NAME, onAuthStateChanged, signInWithEmailAndPassword, signOut, signInAnonymously, sendPasswordResetEmail, updatePassword,
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, onSnapshot, serverTimestamp, getDocs };

// Учителя входят по логину. Внутри Firebase логин превращается в служебный адрес вида логин@<домен проекта>
export const LOGIN_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/;
export function toEmail(x){ x = String(x||"").trim().toLowerCase(); if (x.includes("@")) return x;
  if (!LOGIN_RE.test(x)) { const e = new Error("bad login"); e.code = "auth/invalid-email"; throw e; }
  return x + "@" + ((FIREBASE_CONFIG && FIREBASE_CONFIG.authDomain) || "uroki.local"); }
export function toLogin(email){ email = String(email||""); const d = "@" + ((FIREBASE_CONFIG && FIREBASE_CONFIG.authDomain) || ""); return email.endsWith(d) ? email.slice(0, -d.length) : email; }

// Админ — тот, чью почту правила базы пускают к списку учителей (почта хранится только в правилах Firebase)
export async function checkAdmin(u){ if(!u || u.isAnonymous) return false; try { await getDocs(query(collection(db,"users"), limit(1))); return true; } catch(e){ return false; } }

// Создать учителя, не выходя из аккаунта админа: второй экземпляр приложения
export async function createTeacherAccount(email, password){
  const sec = initializeApp(FIREBASE_CONFIG, "sec" + Date.now());
  const a2 = getAuth(sec);
  const cred = await createUserWithEmailAndPassword(a2, email, password);
  const uid = cred.user.uid; await signOut(a2);
  return uid;
}

export const $ = id => document.getElementById(id);
export const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function notReady(){
  document.body.innerHTML = '<main class="wrap"><div class="card"><h1>Сайт ещё не подключён</h1><p>Открой файл <b>firebase-config.js</b> и вставь туда настройки своего проекта Firebase. Как это сделать, написано в инструкции.</p></div></main>';
}
export const errRu = e => {
  const c = (e && e.code) || "";
  const m = {"auth/invalid-credential":"Неверный логин или пароль.","auth/wrong-password":"Неверный пароль.","auth/user-not-found":"Такого пользователя нет.",
    "auth/email-already-in-use":"Этот логин уже занят.","auth/weak-password":"Пароль слишком короткий (нужно 6 символов и больше).",
    "auth/invalid-email":"Логин: от 3 до 30 латинских букв или цифр, можно точку, дефис и _.","auth/requires-recent-login":"Выйди и войди снова, потом смени пароль.","auth/too-many-requests":"Слишком много попыток. Подожди немного.",
    "auth/admin-restricted-operation":"В Firebase не включён вход учеников: Authentication → Sign-in method → Anonymous → Enable.","auth/operation-not-allowed":"В Firebase не включён этот способ входа (см. инструкцию, шаг 3).","permission-denied":"Нет доступа. Проверь правила базы (шаг 5 инструкции)."};
  return m[c] || ("Ошибка: " + (e && e.message || e));
};
