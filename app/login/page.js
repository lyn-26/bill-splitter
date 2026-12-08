"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isConfigured, supabase, useUser } from "@/lib/supabase";
import SetupNotice from "../components/SetupNotice";

// Where to go after logging in, e.g. /login?next=/history
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  // Only allow paths inside this app.
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useUser();
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { type, text }

  // Already logged in? Skip this page.
  useEffect(() => {
    if (!loading && user) router.replace(nextPath());
  }, [loading, user, router]);

  const submit = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage(null);

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage({ type: "error", text: error.message });
      } else {
        router.replace(nextPath());
      }
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setMessage({ type: "error", text: error.message });
      } else if (data.session) {
        // Email confirmation is off, so the user is logged in right away.
        router.replace(nextPath());
      } else {
        setMessage({
          type: "error",
          text:
            "Account created, but Supabase is still asking for email confirmation. " +
            "Turn off “Confirm email” in Supabase (Authentication → Sign In / Providers → Email), then log in.",
        });
      }
    }
    setBusy(false);
  };

  const isLogin = mode === "login";

  return (
    <main>
      <section className="card auth-card">
        <h1>{isLogin ? "Log in" : "Create account"}</h1>
        <p className="subtitle">
          {isLogin ? "Log in to save splits and see your history." : "Sign up with your email and a password."}
        </p>

        {!isConfigured ? (
          <SetupNotice />
        ) : (
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                minLength={6}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {!isLogin && <p className="history-meta">At least 6 characters.</p>}
            </div>
            <button type="submit" className="primary full" disabled={busy}>
              {busy ? "Please wait…" : isLogin ? "Log in" : "Create account"}
            </button>

            {message && <p className={`notice ${message.type}`}>{message.text}</p>}

            <p className="history-meta" style={{ marginTop: 16, textAlign: "center" }}>
              {isLogin ? "No account yet? " : "Already have an account? "}
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  setMode(isLogin ? "signup" : "login");
                  setMessage(null);
                }}
              >
                {isLogin ? "Create one" : "Log in"}
              </button>
            </p>
          </form>
        )}
      </section>
    </main>
  );
}
