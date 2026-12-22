import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { FIREBASE_CONFIG, isFirebaseConfigured } from '../firebaseConfig';
import {
  DISTRICTS,
  type AuthUser,
  type LeaderboardEntry,
  type PendingScoreRecord,
  type PlayerProgress,
} from './types';

const AUTH_GUEST_KEY = 'rasta_amar_guest_user_v1';
const OFFLINE_QUEUE_KEY = 'rasta_amar_offline_queue_v1';
const LOCAL_SCORES_KEY = 'rasta_amar_local_board_v1';

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

function ensureFirebase(): { auth: Auth; db: Firestore } | null {
  if (!isFirebaseConfigured()) return null;
  if (!appInstance) {
    appInstance = initializeApp(FIREBASE_CONFIG);
    authInstance = getAuth(appInstance);
    dbInstance = getFirestore(appInstance);
  }
  return { auth: authInstance!, db: dbInstance! };
}

export function isFirebaseReady(): boolean {
  return isFirebaseConfigured();
}

export function mapFirebaseUser(user: User): AuthUser {
  return {
    uid: user.uid,
    name: user.displayName || 'অটো ড্রাইভার',
    photoURL: user.photoURL || null,
    email: user.email || null,
    isGuest: false,
  };
}

export function getSavedGuestUser(): AuthUser {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(AUTH_GUEST_KEY);
      if (raw) return JSON.parse(raw) as AuthUser;
    } catch {
      // ignore
    }
  }
  const guest: AuthUser = {
    uid: `guest_${Math.random().toString(36).slice(2, 10)}`,
    name: 'অতিথি ড্রাইভার',
    photoURL: null,
    email: null,
    isGuest: true,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AUTH_GUEST_KEY, JSON.stringify(guest));
    } catch {
      // ignore
    }
  }
  return guest;
}

export function subscribeAuth(
  callback: (user: AuthUser | null) => void,
): () => void {
  const fb = ensureFirebase();
  if (!fb) {
    // Check if guest already exists in localStorage
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(AUTH_GUEST_KEY);
      if (raw) {
        try {
          callback(JSON.parse(raw) as AuthUser);
          return () => {};
        } catch {
          // ignore
        }
      }
    }
    callback(null);
    return () => {};
  }

  return onAuthStateChanged(fb.auth, (fbUser) => {
    if (fbUser) {
      callback(mapFirebaseUser(fbUser));
    } else {
      callback(null);
    }
  });
}

export async function loginWithGoogle(): Promise<{
  user: AuthUser | null;
  error?: string;
}> {
  const fb = ensureFirebase();
  if (!fb) {
    return {
      user: null,
      error: 'CONFIG_MISSING',
    };
  }
  try {
    const provider = new GoogleAuthProvider();
    const res = await signInWithPopup(fb.auth, provider);
    const mapped = mapFirebaseUser(res.user);
    return { user: mapped };
  } catch (err) {
    return {
      user: null,
      error: err instanceof Error ? err.message : 'Google login failed',
    };
  }
}

export async function logoutUser(): Promise<void> {
  const fb = ensureFirebase();
  if (fb) {
    try {
      await signOut(fb.auth);
    } catch {
      // ignore
    }
  }
}

export function loadOfflineQueue(): PendingScoreRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as PendingScoreRecord[]) : [];
  } catch {
    return [];
  }
}

function saveOfflineQueue(queue: PendingScoreRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore
  }
}

function recordLocalLeaderboard(record: PendingScoreRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(LOCAL_SCORES_KEY);
    const list: LeaderboardEntry[] = raw ? JSON.parse(raw) : [];
    const entry: LeaderboardEntry = {
      id: record.id,
      uid: record.uid,
      name: record.name,
      photoURL: record.photoURL,
      score: record.score,
      distance: record.distance,
      districtIndex: record.districtIndex,
      districtNameBn: record.districtNameBn,
      date: new Date(record.createdAt).toLocaleDateString('bn-BD'),
    };
    list.push(entry);
    list.sort((a, b) => b.score - a.score);
    window.localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    // ignore
  }
}

export function getLocalLeaderboard(currentUid: string | null): LeaderboardEntry[] {
  const demoSeeds: LeaderboardEntry[] = [
    {
      id: 'seed_1',
      uid: 'demo_1',
      name: 'রহিম মামা (ঢাকা)',
      photoURL: null,
      score: 18500,
      distance: 4200,
      districtIndex: 2,
      districtNameBn: 'চট্টগ্রাম',
      date: 'আজ',
    },
    {
      id: 'seed_2',
      uid: 'demo_2',
      name: 'করিম ভাই (সিলেট)',
      photoURL: null,
      score: 13200,
      distance: 2850,
      districtIndex: 1,
      districtNameBn: 'সিলেট',
      date: 'আজ',
    },
    {
      id: 'seed_3',
      uid: 'demo_3',
      name: 'জসিম অটোওয়ালা',
      photoURL: null,
      score: 8900,
      distance: 1920,
      districtIndex: 0,
      districtNameBn: 'ঢাকা',
      date: 'গতকাল',
    },
    {
      id: 'seed_4',
      uid: 'demo_4',
      name: 'সোহেল মাস্তান',
      photoURL: null,
      score: 4800,
      distance: 1180,
      districtIndex: 0,
      districtNameBn: 'ঢাকা',
      date: 'গতকাল',
    },
  ];

  let localList: LeaderboardEntry[] = [];
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(LOCAL_SCORES_KEY);
      if (raw) localList = JSON.parse(raw) as LeaderboardEntry[];
    } catch {
      // ignore
    }
  }

  return [...localList, ...demoSeeds]
    .sort((a, b) => b.score - a.score)
    .slice(0, 25)
    .map((e) => ({
      ...e,
      isCurrentUser: Boolean(currentUid && e.uid === currentUid),
    }));
}

export async function saveScoreWithOfflineFallback(
  user: AuthUser,
  score: number,
  distance: number,
  districtIndex: number,
  progress: PlayerProgress,
): Promise<{ syncedOnline: boolean }> {
  const district = DISTRICTS[districtIndex] || DISTRICTS[0];
  const record: PendingScoreRecord = {
    id: `run_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    uid: user.uid,
    name: user.name,
    photoURL: user.photoURL,
    score,
    distance,
    districtIndex,
    districtNameBn: district.nameBn,
    createdAt: Date.now(),
  };

  // Always update local board immediately for instant feedback
  recordLocalLeaderboard(record);

  const fb = ensureFirebase();
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  if (!fb || !isOnline || user.isGuest) {
    // Queue only real Firebase accounts or keep in offline storage until configured
    if (!user.isGuest) {
      const q = loadOfflineQueue();
      q.push(record);
      saveOfflineQueue(q.slice(-20));
    }
    return { syncedOnline: false };
  }

  try {
    await addDoc(collection(fb.db, 'leaderboard'), {
      uid: user.uid,
      name: user.name.slice(0, 60),
      photoURL: user.photoURL || '',
      score: Math.round(score),
      distance: Math.round(distance),
      districtIndex,
      districtNameBn: district.nameBn,
      date: new Date().toISOString().slice(0, 10),
      createdAt: serverTimestamp(),
    });

    await setDoc(
      doc(fb.db, 'users', user.uid),
      {
        uid: user.uid,
        name: user.name.slice(0, 60),
        photoURL: user.photoURL || '',
        bestScore: Math.max(progress.bestScore, Math.round(score)),
        totalCoins: Math.round(progress.totalCoins),
        totalRuns: progress.totalRuns,
        bestDistance: Math.max(progress.bestDistance, Math.round(distance)),
        highestDistrictIndex: Math.max(progress.highestDistrictIndex, districtIndex),
        level: Math.max(1, Math.floor(progress.bestScore / 5000) + 1),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    return { syncedOnline: true };
  } catch {
    const q = loadOfflineQueue();
    q.push(record);
    saveOfflineQueue(q.slice(-20));
    return { syncedOnline: false };
  }
}

export async function flushOfflineQueue(user: AuthUser): Promise<number> {
  const fb = ensureFirebase();
  if (!fb || user.isGuest) return 0;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;

  const queue = loadOfflineQueue();
  if (queue.length === 0) return 0;

  let flushed = 0;
  const remaining: PendingScoreRecord[] = [];
  for (const item of queue) {
    try {
      await addDoc(collection(fb.db, 'leaderboard'), {
        uid: user.uid,
        name: item.name.slice(0, 60),
        photoURL: item.photoURL || '',
        score: Math.round(item.score),
        distance: Math.round(item.distance),
        districtIndex: item.districtIndex,
        districtNameBn: item.districtNameBn,
        date: new Date(item.createdAt).toISOString().slice(0, 10),
        createdAt: serverTimestamp(),
      });
      flushed++;
    } catch {
      remaining.push(item);
    }
  }
  saveOfflineQueue(remaining);
  return flushed;
}

export function subscribeLeaderboard(
  currentUid: string | null,
  onData: (entries: LeaderboardEntry[], source: 'firebase' | 'local') => void,
): () => void {
  const fb = ensureFirebase();
  if (!fb) {
    onData(getLocalLeaderboard(currentUid), 'local');
    return () => {};
  }

  const q = query(
    collection(fb.db, 'leaderboard'),
    orderBy('score', 'desc'),
    limit(25),
  );

  const unsub: Unsubscribe = onSnapshot(
    q,
    (snap) => {
      const entries: LeaderboardEntry[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        entries.push({
          id: docSnap.id,
          uid: String(d.uid || ''),
          name: String(d.name || 'ড্রাইভার'),
          photoURL: d.photoURL ? String(d.photoURL) : null,
          score: Number(d.score || 0),
          distance: Number(d.distance || 0),
          districtIndex: Number(d.districtIndex || 0),
          districtNameBn: String(d.districtNameBn || 'ঢাকা'),
          date: String(d.date || ''),
          isCurrentUser: Boolean(currentUid && d.uid === currentUid),
        });
      });
      onData(entries, 'firebase');
    },
    () => {
      onData(getLocalLeaderboard(currentUid), 'local');
    },
  );
  return unsub;
}

export async function fetchUserProfile(uid: string): Promise<Partial<PlayerProgress> | null> {
  const fb = ensureFirebase();
  if (!fb) return null;
  try {
    const snap = await getDoc(doc(fb.db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      bestScore: Number(d.bestScore || 0),
      totalCoins: Number(d.totalCoins || 0),
      totalRuns: Number(d.totalRuns || 0),
      bestDistance: Number(d.bestDistance || 0),
      highestDistrictIndex: Number(d.highestDistrictIndex || 0),
    };
  } catch {
    return null;
  }
}
