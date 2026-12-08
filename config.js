// ===== Midrar Academy app settings =====
// 1. Paste the settings Firebase shows you (Project settings → Your apps → Web app → "SDK setup and configuration" → Config).
// 2. Put the principal's email in OWNER_EMAILS (the same email as in firestore.rules).
// These values are not secret: the database rules (firestore.rules) are what protect the data.

export const firebaseConfig = {
  apiKey: "PASTE_API_KEY_HERE",
  authDomain: "midrar-academy.firebaseapp.com",
  projectId: "midrar-academy",
  storageBucket: "midrar-academy.appspot.com",
  messagingSenderId: "PASTE_SENDER_ID_HERE",
  appId: "PASTE_APP_ID_HERE"
};

// The principal's email address(es). Whoever signs in with one of these (after confirming the email) is the principal.
export const OWNER_EMAILS = ["PRINCIPAL_EMAIL_HERE"];
