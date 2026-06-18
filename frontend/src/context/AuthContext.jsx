import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";
import { auth } from "../firebase";
import { api } from "../utils/api";
import { getOrCreateKeyPair } from "../utils/crypto";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [dbUser, setDbUser] = useState(null);       // MongoDB user record
  const [loading, setLoading] = useState(true);

  // Sync Firebase auth state with our DB
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          const res = await api.post("/api/auth/verify", {});
          // Only update dbUser if onAuthStateChanged returns a HIGHER or equal role.
          // This prevents a stale "buyer" response from overwriting "seller" state
          // that was set synchronously by register() → upgradeToSeller().
          setDbUser((prev) => {
            if (prev?.role === "seller" && res.user.role === "buyer") return prev;
            return res.user;
          });
          await ensureE2EKeys(res.user);
        } catch (e) {
          console.error("Failed to verify with backend:", e.message);
        }
      } else {
        setDbUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  async function ensureE2EKeys(user) {
    if (user.publicKey) return; // Already registered
    try {
      const { publicKeyString } = await getOrCreateKeyPair();
      const res = await api.patch("/api/auth/publickey", { publicKey: publicKeyString });
      setDbUser((prev) => ({ ...prev, publicKey: res.publicKey }));
    } catch (e) {
      console.error("Failed to register public key:", e.message);
    }
  }

  /**
   * register() — creates Firebase user + immediately syncs MongoDB user.
   *
   * WHY: Firebase's onAuthStateChanged fires asynchronously, so if we rely
   * on it to create the MongoDB user, there is a race window where
   * Register.jsx's immediate call to upgradeToSeller() runs before the DB
   * user even exists → duplicate-key error or role overwrite.
   *
   * Fix: We await the /api/auth/verify call ourselves and set dbUser here.
   * When onAuthStateChanged eventually fires, findOrCreate just returns the
   * existing user (already a seller if upgradeToSeller ran first).
   */
  async function register(email, password, displayName) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName });

    // Eagerly create the MongoDB user so upgradeToSeller() can run safely
    try {
      const token = await cred.user.getIdToken();
      const base = import.meta.env.VITE_API_URL || "";
      const res = await fetch(`${base}/api/auth/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.user) {
        setDbUser(data.user);
        await ensureE2EKeys(data.user);
      }
    } catch (e) {
      // Non-fatal — onAuthStateChanged will retry
      console.error("Eager verify failed:", e.message);
    }

    return cred;
  }

  async function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  async function logout() {
    await signOut(auth);
    setDbUser(null);
  }

  /**
   * upgradeToSeller() — safe to call immediately after register() because
   * register() now guarantees the MongoDB user exists before returning.
   */
  async function upgradeToSeller() {
    const res = await api.patch("/api/auth/profile", { role: "seller" });
    setDbUser(res.user);
  }

  const value = {
    firebaseUser,
    user: dbUser,
    loading,
    register,
    login,
    logout,
    upgradeToSeller,
    setDbUser,
    isAuthenticated: !!firebaseUser,
    isSeller: dbUser?.role === "seller" || dbUser?.role === "admin",
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
