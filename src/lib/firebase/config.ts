import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

export function getFirebaseClient(): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
} | null {
  if (typeof window === "undefined" || !isFirebaseConfigured) return null;

  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!authInstance) authInstance = getAuth(appInstance);
  if (!dbInstance) dbInstance = getFirestore(appInstance);

  // Optional Google Analytics (free tier, browser-only & safe when blocked)
  if (
    firebaseConfig.measurementId &&
    appInstance &&
    !(window as unknown as { __ncrAnalytics?: boolean }).__ncrAnalytics
  ) {
    (window as unknown as { __ncrAnalytics?: boolean }).__ncrAnalytics = true;
    import("firebase/analytics")
      .then(async ({ getAnalytics, isSupported }) => {
        if (appInstance && (await isSupported())) {
          getAnalytics(appInstance);
        }
      })
      .catch(() => {
        // Analytics remains optional if unsupported or blocked
      });
  }

  // Optional App Check on Spark free plan (only if configured)
  const appCheckSiteKey = process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY;
  if (appCheckSiteKey && appInstance && !(window as unknown as { __ncrAppCheck?: boolean }).__ncrAppCheck) {
    (window as unknown as { __ncrAppCheck?: boolean }).__ncrAppCheck = true;
    import("firebase/app-check")
      .then(({ initializeAppCheck, ReCaptchaV3Provider }) => {
        if (appInstance) {
          initializeAppCheck(appInstance, {
            provider: new ReCaptchaV3Provider(appCheckSiteKey),
            isTokenAutoRefreshEnabled: true,
          });
        }
      })
      .catch(() => {
        // App Check stays optional if blocked by ad-blocker or local dev
      });
  }

  return { app: appInstance, auth: authInstance, db: dbInstance };
}
