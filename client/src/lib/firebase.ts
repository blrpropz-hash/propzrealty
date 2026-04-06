import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDF_VvSnEE63Adm1zQOW92CsMsuTV8CSNU",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "propz-webapp.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "propz-webapp",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "propz-webapp.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "375594102622",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:375594102622:web:aa921c95a5f379a273a9cf",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-8Y11ZP97KR",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// OTP SMS templates will respect this locale when supported.
auth.languageCode = "en";
