// ===== Midrar Academy app settings =====
// Firebase project: midrar-academy (ID midrar-academy-efdd1).
// These values are not secret: the database rules (firestore.rules) are what protect the data.

export const firebaseConfig = {
  apiKey: "AIzaSyD5mOcoBiLdBex0VHpqQW6EIjkk-xOZpOw",
  authDomain: "midrar-academy-efdd1.firebaseapp.com",
  projectId: "midrar-academy-efdd1",
  storageBucket: "midrar-academy-efdd1.firebasestorage.app",
  messagingSenderId: "911412389027",
  appId: "1:911412389027:web:4a1e32a60eefc331fb4b16"
};

// The principal's email address(es). Whoever signs in with one of these (after confirming the email) is the principal.
// Keep this the same as ownerEmails() in firestore.rules.
export const OWNER_EMAILS = ["midraracademy0@gmail.com"];
