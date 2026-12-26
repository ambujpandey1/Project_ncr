"use client";

import { useState } from "react";
import { X, Cloud, LogOut, ShieldCheck } from "lucide-react";
import { useGameStore } from "@/game/store";
import {
  isFirebaseConfigured,
  logoutFirebase,
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/lib/firebase/service";

export function AuthModal() {
  const open = useGameStore((s) => s.authOpen);
  const setAuthOpen = useGameStore((s) => s.setAuthOpen);
  const user = useGameStore((s) => s.user);
  const setUser = useGameStore((s) => s.setUser);
  const pushToast = useGameStore((s) => s.pushToast);

  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") {
        const info = await signInWithEmail(email, password);
        setUser(info);
        pushToast(`Signed in as ${info.displayName}`, "success");
        setAuthOpen(false);
      } else if (mode === "signup") {
        const info = await signUpWithEmail(email, password, username || "NCR Driver");
        setUser(info);
        pushToast(`Welcome to PROJECT NCR, ${info.displayName}!`, "success");
        setAuthOpen(false);
      } else {
        await resetPassword(email);
        pushToast("Password reset link sent to your email.", "info");
        setMode("login");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-ui-control
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="ncr-glass-gold w-full max-w-md rounded-2xl p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-sky-400" />
            <h2 className="font-display text-2xl font-bold text-white uppercase">
              PROJECT NCR Account
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setAuthOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isFirebaseConfigured ? (
          <div className="space-y-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-slate-200">
            <div className="flex items-center gap-2 font-bold text-amber-300">
              <ShieldCheck className="h-4 w-4" />
              Local Offline Save Mode Active
            </div>
            <p className="text-slate-300">
              Firebase credentials are not configured yet. Your game progress automatically saves to
              browser IndexedDB &amp; LocalStorage with zero billing required.
            </p>
            <p className="text-slate-400">
              To enable free Spark-plan cloud login &amp; Firestore sync, copy{" "}
              <code className="text-amber-300">.env.example</code> to{" "}
              <code className="text-amber-300">.env.local</code> (see{" "}
              <code className="text-amber-300">FIREBASE_SETUP.md</code>).
            </p>
          </div>
        ) : user ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm">
              <div className="font-bold text-white">{user.displayName}</div>
              <div className="text-xs text-emerald-300">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logoutFirebase();
                setUser(null);
                pushToast("Signed out.", "info");
                setAuthOpen(false);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 py-2.5 text-sm font-bold text-rose-300"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-sm">
            {mode === "signup" && (
              <input
                type="text"
                required
                placeholder="Driver Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-white outline-none focus:border-amber-400"
              />
            )}
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-white outline-none focus:border-amber-400"
            />
            {mode !== "reset" && (
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (6+ chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3.5 py-2.5 text-white outline-none focus:border-amber-400"
              />
            )}
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-amber-500 py-2.5 font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
            >
              {busy
                ? "Please wait..."
                : mode === "login"
                  ? "Sign In"
                  : mode === "signup"
                    ? "Create Account"
                    : "Send Reset Link"}
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const info = await signInWithGoogle();
                  setUser(info);
                  pushToast(`Signed in with Google as ${info.displayName}`, "success");
                  setAuthOpen(false);
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Google sign-in failed.");
                }
              }}
              className="ncr-glass w-full rounded-xl py-2.5 text-xs font-semibold text-white hover:border-sky-400/50"
            >
              Continue with Google
            </button>
            <div className="flex justify-between pt-1 text-xs text-slate-400">
              <button
                type="button"
                onClick={() => setMode(mode === "signup" ? "login" : "signup")}
                className="hover:text-amber-300"
              >
                {mode === "signup" ? "Have an account? Sign in" : "New player? Register"}
              </button>
              <button type="button" onClick={() => setMode("reset")} className="hover:text-amber-300">
                Forgot password?
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
