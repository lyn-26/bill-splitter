"use client";

import { useEffect, useState } from "react";

const TIP_PRESETS = [0, 15, 18, 20, 25];

let nextId = 1;
const newId = () => nextId++;

function toNumber(value) {
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function formatMoney(cents) {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

// Split `totalCents` across `weights` so the parts always add up exactly
// to the total (leftover pennies go to the largest remainders).
function allocate(totalCents, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0 || totalCents <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (totalCents * w) / sum);
  const parts = raw.map(Math.floor);
  let leftover = totalCents - parts.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; leftover > 0; k = (k + 1) % order.length, leftover--) {
    parts[order[k].i] += 1;
  }
  return parts;
}

export default function Home() {
  const [mode, setMode] = useState("even");
  const [people, setPeople] = useState([
    { id: newId(), name: "" },
    { id: newId(), name: "" },
  ]);
  const [subtotal, setSubtotal] = useState("");
  const [items, setItems] = useState([
    { id: newId(), name: "", price: "", sharedBy: [] },
  ]);
  const [tax, setTax] = useState("");
  const [tipPercent, setTipPercent] = useState("18");
  const [theme, setTheme] = useState("light");

  // Pick up the theme the layout script already applied.
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };

  const displayName = (person, index) => person.name.trim() || `Person ${index + 1}`;

  // ---- People ----
  const addPerson = () => setPeople([...people, { id: newId(), name: "" }]);
  const updatePerson = (id, name) =>
    setPeople(people.map((p) => (p.id === id ? { ...p, name } : p)));
  const removePerson = (id) => {
    if (people.length <= 1) return;
    setPeople(people.filter((p) => p.id !== id));
    setItems(items.map((it) => ({ ...it, sharedBy: it.sharedBy.filter((pid) => pid !== id) })));
  };

  // ---- Items ----
  const addItem = () =>
    setItems([...items, { id: newId(), name: "", price: "", sharedBy: [] }]);
  const updateItem = (id, field, value) =>
    setItems(items.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  const removeItem = (id) => setItems(items.filter((it) => it.id !== id));
  const toggleShare = (itemId, personId) =>
    setItems(
      items.map((it) => {
        if (it.id !== itemId) return it;
        const has = it.sharedBy.includes(personId);
        return {
          ...it,
          sharedBy: has
            ? it.sharedBy.filter((pid) => pid !== personId)
            : [...it.sharedBy, personId],
        };
      })
    );

  // ---- Math (all in cents to avoid floating point errors) ----
  const personIndex = new Map(people.map((p, i) => [p.id, i]));
  let foodShares; // each person's share of food, in cents
  let subtotalCents;

  if (mode === "even") {
    subtotalCents = Math.round(toNumber(subtotal) * 100);
    foodShares = allocate(subtotalCents, people.map(() => 1));
  } else {
    foodShares = people.map(() => 0);
    subtotalCents = 0;
    for (const it of items) {
      const cents = Math.round(toNumber(it.price) * 100);
      subtotalCents += cents;
      // No one selected = shared by everyone.
      const sharers = it.sharedBy.length ? it.sharedBy : people.map((p) => p.id);
      const parts = allocate(cents, sharers.map(() => 1));
      sharers.forEach((pid, k) => {
        foodShares[personIndex.get(pid)] += parts[k];
      });
    }
  }

  const taxCents = Math.round(toNumber(tax) * 100);
  const tipCents = Math.round((subtotalCents * toNumber(tipPercent)) / 100);
  const totalCents = subtotalCents + taxCents + tipCents;

  // Tax and tip are split in proportion to what each person ordered.
  // (If no food has been entered yet, fall back to an even split.)
  const weights = subtotalCents > 0 ? foodShares : people.map(() => 1);
  const taxShares = allocate(taxCents, weights);
  const tipShares = allocate(tipCents, weights);
  const personTotals = people.map((_, i) => foodShares[i] + taxShares[i] + tipShares[i]);

  const reset = () => {
    setSubtotal("");
    setTax("");
    setTipPercent("18");
    setItems([{ id: newId(), name: "", price: "", sharedBy: [] }]);
    setPeople([
      { id: newId(), name: "" },
      { id: newId(), name: "" },
    ]);
  };

  return (
    <main>
      <div className="header">
        <div>
          <h1>Bill Splitter</h1>
          <p className="subtitle">Work out who owes what, including tax and tip.</p>
        </div>
        <button
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
        </button>
      </div>

      <div className="tabs" role="tablist">
        <button
          role="tab"
          aria-selected={mode === "even"}
          className={mode === "even" ? "active" : ""}
          onClick={() => setMode("even")}
        >
          Split evenly
        </button>
        <button
          role="tab"
          aria-selected={mode === "items"}
          className={mode === "items" ? "active" : ""}
          onClick={() => setMode("items")}
        >
          Split by item
        </button>
      </div>

      {/* People */}
      <section className="card">
        <h2>People ({people.length})</h2>
        {people.map((p, i) => (
          <div className="row" key={p.id}>
            <input
              type="text"
              placeholder={`Person ${i + 1}`}
              value={p.name}
              onChange={(e) => updatePerson(p.id, e.target.value)}
              aria-label={`Name of person ${i + 1}`}
            />
            <button
              className="remove"
              onClick={() => removePerson(p.id)}
              disabled={people.length <= 1}
              aria-label={`Remove ${displayName(p, i)}`}
            >
              ✕
            </button>
          </div>
        ))}
        <button onClick={addPerson}>+ Add person</button>
      </section>

      {/* Bill */}
      <section className="card">
        <h2>Bill</h2>

        {mode === "even" ? (
          <div style={{ marginBottom: 14 }}>
            <label htmlFor="subtotal">Subtotal ($)</label>
            <input
              id="subtotal"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={subtotal}
              onChange={(e) => setSubtotal(e.target.value)}
            />
          </div>
        ) : (
          <div style={{ marginBottom: 14 }}>
            {items.length === 0 && <p className="empty">No items yet.</p>}
            {items.map((it, n) => (
              <div className="item" key={it.id}>
                <div className="row">
                  <input
                    type="text"
                    placeholder={`Item ${n + 1}`}
                    value={it.name}
                    onChange={(e) => updateItem(it.id, "name", e.target.value)}
                    aria-label={`Name of item ${n + 1}`}
                  />
                  <input
                    className="price"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={it.price}
                    onChange={(e) => updateItem(it.id, "price", e.target.value)}
                    aria-label={`Price of item ${n + 1}`}
                  />
                  <button
                    className="remove"
                    onClick={() => removeItem(it.id)}
                    aria-label={`Remove item ${n + 1}`}
                  >
                    ✕
                  </button>
                </div>
                <div className="chips">
                  <span className="hint">
                    {it.sharedBy.length ? "Shared by:" : "Shared by everyone — or pick:"}
                  </span>
                  {people.map((p, i) => (
                    <button
                      key={p.id}
                      className={`chip ${it.sharedBy.includes(p.id) ? "on" : ""}`}
                      onClick={() => toggleShare(it.id, p.id)}
                      aria-pressed={it.sharedBy.includes(p.id)}
                    >
                      {displayName(p, i)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button onClick={addItem}>+ Add item</button>
          </div>
        )}

        <div className="grid">
          <div>
            <label htmlFor="tax">Tax ($)</label>
            <input
              id="tax"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={tax}
              onChange={(e) => setTax(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="tip">Tip (% of subtotal)</label>
            <input
              id="tip"
              type="number"
              min="0"
              step="1"
              inputMode="decimal"
              value={tipPercent}
              onChange={(e) => setTipPercent(e.target.value)}
            />
            <div className="tip-presets">
              {TIP_PRESETS.map((t) => (
                <button
                  key={t}
                  className={toNumber(tipPercent) === t ? "active" : ""}
                  onClick={() => setTipPercent(String(t))}
                >
                  {t}%
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="card">
        <h2>Summary</h2>
        <div className="summary-line">
          <span>Subtotal</span>
          <span>{formatMoney(subtotalCents)}</span>
        </div>
        <div className="summary-line">
          <span>Tax</span>
          <span>{formatMoney(taxCents)}</span>
        </div>
        <div className="summary-line">
          <span>Tip ({toNumber(tipPercent)}%)</span>
          <span>{formatMoney(tipCents)}</span>
        </div>
        <div className="summary-line total">
          <span>Total</span>
          <span>{formatMoney(totalCents)}</span>
        </div>

        <div className="people-totals">
          {people.map((p, i) => (
            <div className="person-total" key={p.id}>
              <div>
                {displayName(p, i)}
                {mode === "items" && totalCents > 0 && (
                  <small>
                    Food {formatMoney(foodShares[i])} · Tax {formatMoney(taxShares[i])} · Tip{" "}
                    {formatMoney(tipShares[i])}
                  </small>
                )}
              </div>
              <strong>{formatMoney(personTotals[i])}</strong>
            </div>
          ))}
        </div>
      </section>

      <button className="primary" onClick={reset}>
        Start over
      </button>
    </main>
  );
}
