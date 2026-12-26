import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirebaseClient, isFirebaseConfigured } from "./config";
import type { AuthUserInfo, SaveGamePayload } from "@/game/types";

export { isFirebaseConfigured };

export function subscribeToAuth(cb: (user: AuthUserInfo | null) => void): () => void {
  const client = getFirebaseClient();
  if (!client) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(client.auth, (fbUser) => {
    if (!fbUser) {
      cb(null);
      return;
    }
    cb({
      uid: fbUser.uid,
      displayName: fbUser.displayName || fbUser.email?.split("@")[0] || "NCR Driver",
      email: fbUser.email || "",
      isCloud: true,
    });
  });
}

export async function signUpWithEmail(
  email: string,
  password: string,
  username: string
): Promise<AuthUserInfo> {
  const client = getFirebaseClient();
  if (!client) throw new Error("Firebase is not configured. Running in local offline mode.");
  const cred = await createUserWithEmailAndPassword(client.auth, email, password);
  await updateProfile(cred.user, { displayName: username });
  await setDoc(
    doc(client.db, "users", cred.user.uid),
    {
      username,
      email,
      avatar: "arjun",
      createdAt: serverTimestamp(),
      level: 1,
      experience: 0,
      money: 5000,
    },
    { merge: true }
  );
  return {
    uid: cred.user.uid,
    displayName: username,
    email,
    isCloud: true,
  };
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUserInfo> {
  const client = getFirebaseClient();
  if (!client) throw new Error("Firebase is not configured. Running in local offline mode.");
  const cred = await signInWithEmailAndPassword(client.auth, email, password);
  return {
    uid: cred.user.uid,
    displayName: cred.user.displayName || email.split("@")[0] || "NCR Driver",
    email: cred.user.email || email,
    isCloud: true,
  };
}

export async function signInWithGoogle(): Promise<AuthUserInfo> {
  const client = getFirebaseClient();
  if (!client) throw new Error("Firebase is not configured. Running in local offline mode.");
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(client.auth, provider);
  await setDoc(
    doc(client.db, "users", cred.user.uid),
    {
      username: cred.user.displayName || "NCR Driver",
      email: cred.user.email || "",
      lastLoginAt: serverTimestamp(),
    },
    { merge: true }
  );
  return {
    uid: cred.user.uid,
    displayName: cred.user.displayName || "NCR Driver",
    email: cred.user.email || "",
    isCloud: true,
  };
}

export async function resetPassword(email: string): Promise<void> {
  const client = getFirebaseClient();
  if (!client) throw new Error("Firebase is not configured.");
  await sendPasswordResetEmail(client.auth, email);
}

export async function logoutFirebase(): Promise<void> {
  const client = getFirebaseClient();
  if (!client) return;
  await signOut(client.auth);
}

export async function saveGameToCloud(uid: string, payload: SaveGamePayload): Promise<boolean> {
  const client = getFirebaseClient();
  if (!client) return false;
  // Note: Economy values (money/xp/rewards) are strictly guarded in firestore.rules
  // so clients can only save position/state checkpoints here; trusted server logic grants rewards.
  await setDoc(
    doc(client.db, "users", uid, "gameSaves", "primary"),
    {
      position: payload.position,
      rotationY: payload.rotationY,
      health: payload.health,
      stamina: payload.stamina,
      characterId: payload.characterId,
      activeMissionId: payload.activeMissionId,
      lastSavedAt: serverTimestamp(),
    },
    { merge: true }
  );
  return true;
}

export async function loadGameFromCloud(uid: string): Promise<Partial<SaveGamePayload> | null> {
  const client = getFirebaseClient();
  if (!client) return null;
  const snap = await getDoc(doc(client.db, "users", uid, "gameSaves", "primary"));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    position: data.position,
    rotationY: data.rotationY,
    health: data.health,
    stamina: data.stamina,
    characterId: data.characterId,
    activeMissionId: data.activeMissionId,
    lastSavedAt: new Date().toISOString(),
  };
}
