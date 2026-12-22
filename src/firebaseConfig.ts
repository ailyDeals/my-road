/**
 * ============================================================
 *  🔥 এখানে তোমার নিজের Firebase Config বসাও!
 *  Firebase Console -> Project Settings -> Your apps (Web)
 *  থেকে পাওয়া মানগুলো নিচে paste করো।
 * ============================================================
 */
export interface FirebaseAppConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

export const FIREBASE_CONFIG: FirebaseAppConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
  measurementId: '',
};

/**
 * Firebase config বসানো হয়েছে কিনা চেক করে।
 * খালি থাকলে গেম automatically Offline / LocalStorage মোডে চলবে।
 */
export function isFirebaseConfigured(): boolean {
  return Boolean(
    FIREBASE_CONFIG.apiKey &&
      FIREBASE_CONFIG.authDomain &&
      FIREBASE_CONFIG.projectId &&
      FIREBASE_CONFIG.appId &&
      !FIREBASE_CONFIG.apiKey.includes('YOUR_'),
  );
}
