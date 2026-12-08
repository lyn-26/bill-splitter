"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isConfigured, supabase, useUser } from "@/lib/supabase";
import SetupNotice from "../components/SetupNotice";

function formatMoney(cents) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function HistoryPage() {
  const router = useRouter();
  const { user, loading } = useUser();
  const [splits, setSplits] = useState(null); // null = still loading
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // History needs a login.
  useEffect(() => {
    if (isConfigured && !loading && !user) router.replace("/login?next=/history");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("splits")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setSplits(data);
      });
  }, [user]);

  const remove = async (split) => {
    const label = split.title || formatDate(split.created_at);
    if (!window.confirm(`Delete "${label}" from your history? This can't be undone.`)) return;
    setDeletingId(split.id);
    const { error } = await supabase.from("splits").delete().eq("id", split.id);
    setDeletingId(null);
    if (error) setError(error.message);
    else setSplits((s) => s.filter((x) => x.id !== split.id));
  };

  return (
    <main>
      <h1>History</h1>
      <p className="subtitle">Your saved splits, newest first.</p>

      {!isConfigured ? (
        <SetupNotice />
      ) : error ? (
        <p className="notice error">Couldn&apos;t load your history: {error}</p>
      ) : !user || splits === null ? (
        <p className="empty">Loading…</p>
      ) : splits.length === 0 ? (
        <section className="card">
          <p className="empty">No saved splits yet.</p>
          <Link href="/">Go to the calculator →</Link>
        </section>
      ) : (
        splits.map((s) => (
          <section className="card history-item" key={s.id}>
            <div className="history-head">
              <div>
                <h2>{s.title || "Untitled split"}</h2>
                <p className="history-meta">
                  {formatDate(s.created_at)} · {s.mode === "even" ? "Split evenly" : "Split by item"} ·{" "}
                  {s.people.length} {s.people.length === 1 ? "person" : "people"}
                </p>
              </div>
              <div className="history-total">{formatMoney(s.total_cents)}</div>
            </div>

            <ul className="history-people">
              {s.people.map((p, i) => (
                <li key={i}>
                  <span>{p.name}</span>
                  <strong>{formatMoney(p.total_cents)}</strong>
                </li>
              ))}
            </ul>

            {s.items.length > 0 && (
              <details style={{ marginTop: 10 }}>
                <summary className="history-meta">Items ({s.items.length})</summary>
                <ul className="history-people">
                  {s.items.map((it, i) => (
                    <li key={i}>
                      <span>
                        {it.name} <span className="history-meta">— {it.shared_by.join(", ")}</span>
                      </span>
                      <span>{formatMoney(it.price_cents)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}

            <div className="history-footer">
              <span>
                Subtotal {formatMoney(s.subtotal_cents)} · Tax {formatMoney(s.tax_cents)} · Tip{" "}
                {Number(s.tip_percent)}% ({formatMoney(s.tip_cents)})
              </span>
              <button
                className="remove"
                onClick={() => remove(s)}
                disabled={deletingId === s.id}
              >
                {deletingId === s.id ? "Deleting…" : "Delete"}
              </button>
            </div>
          </section>
        ))
      )}
    </main>
  );
}
