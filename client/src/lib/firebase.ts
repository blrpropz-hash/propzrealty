import { initializeApp, type FirebaseOptions } from "firebase/app";
import { getAuth } from "firebase/auth";

const devFallback: FirebaseOptions = {
  apiKey: "AIzaSyDF_VvSnEE63Adm1zQOW92CsMsuTV8CSNU",
  authDomain: "propz-webapp.firebaseapp.com",
  projectId: "propz-webapp",
  storageBucket: "propz-webapp.firebasestorage.app",
  messagingSenderId: "375594102622",
  appId: "1:375594102622:web:aa921c95a5f379a273a9cf",
  measurementId: "G-8Y11ZP97KR",
};

function buildFirebaseConfig(): FirebaseOptions {
  const fromEnv: FirebaseOptions = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  };

  if (import.meta.env.PROD) {
    if (!fromEnv.apiKey || !fromEnv.projectId) {
      console.warn(
        "[Propz Realty] Production build is missing VITE_FIREBASE_* in env. Falling back to bundled config; set env and rebuild for your own Firebase project.",
      );
      return devFallback;
    }
    return {
      apiKey: fromEnv.apiKey || "",
      authDomain: fromEnv.authDomain || "",
      projectId: fromEnv.projectId || "",
      storageBucket: fromEnv.storageBucket,
      messagingSenderId: fromEnv.messagingSenderId,
      appId: fromEnv.appId || "",
      measurementId: fromEnv.measurementId,
    };
  }

  return {
    apiKey: fromEnv.apiKey || devFallback.apiKey,
    authDomain: fromEnv.authDomain || devFallback.authDomain,
    projectId: fromEnv.projectId || devFallback.projectId,
    storageBucket: fromEnv.storageBucket || devFallback.storageBucket,
    messagingSenderId: fromEnv.messagingSenderId || devFallback.messagingSenderId,
    appId: fromEnv.appId || devFallback.appId,
    measurementId: fromEnv.measurementId || devFallback.measurementId,
  };
}

const app = initializeApp(buildFirebaseConfig());
export const auth = getAuth(app);

auth.languageCode = "en";
