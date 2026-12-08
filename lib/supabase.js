"use client";

import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// True once real values have been put in .env.local.
export const isConfigured =
  Boolean(url && key) && !url.includes("your-project-ref") && !key.startsWith("your-");

// One shared client for the whole app. The login session is kept in the
// browser's localStorage, so users stay logged in between visits.
export const supabase = isConfigured ? createClient(url, key) : null;

// React hook: returns { user, loading } and updates on login/logout.
export function useUser() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return { user, loading };
}
