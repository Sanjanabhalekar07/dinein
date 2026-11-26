"use client";

import { useEffect, useState, type FormEvent } from "react";

const roles = [
  { name: "Manager", description: "Full access to the restaurant workspace", icon: "M" },
  { name: "Cashier", description: "Orders, payments, and daily reports", icon: "C" },
  { name: "Waiter", description: "Tables, orders, and service updates", icon: "W" },
  { name: "Kitchen", description: "Kitchen tickets and preparation status", icon: "K" },
] as const;
type StaffRole = (typeof roles)[number]["name"];
const roleLandingPaths: Record<StaffRole, string> = {
  Manager: "/orders",
  Cashier: "/orders",
  Waiter: "/orders",
  Kitchen: "/kitchen",
};
const keypadDigits = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export default function RoleSelection() {
  const [role, setRole] = useState<StaffRole | null>(null);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/role")
      .then(async (response) => {
        const data = (await response.json()) as { name?: string; error?: string };
        if (!response.ok) throw new Error(data.error ?? "Could not load your account.");
        if (!cancelled) setName(data.name ?? "");
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not load your account.");
      });
    return () => { cancelled = true; };
  }, []);

  async function continueToWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role || pin.length !== 4 || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, pin }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not verify the role PIN.");
      try {
        window.localStorage.setItem("dinein-demo-role", role);
      } catch {
        // The role is also stored in the signed session cookie.
      }
      window.location.replace(roleLandingPaths[role]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not verify the role PIN.");
      setBusy(false);
    }
  }

  function appendDigit(digit: string) {
    setPin((current) => current.length < 4 ? current + digit : current);
    setError("");
  }

  return (
    <main className="auth-page">
      <section className="auth-story" aria-label="Dine In point of sale">
        <div className="brand auth-brand"><span className="brand-mark">d</span><span>Dine In<span className="brand-dot">.</span><small>RESTAURANT POS</small></span></div>
        <div className="auth-story-copy">
          <span className="auth-eyebrow">Your shift, your view</span>
          <h1>Set the pace<br />for <em>service.</em></h1>
          <p>Choose the workspace that fits the role you are working today.</p>
        </div>
        <div className="auth-story-bottom"><span className="auth-orbit">*</span> Made for the rhythm of hospitality</div>
      </section>
      <section className="auth-panel">
        <div className="auth-card role-selection-card">
          <div className="auth-mobile-brand">Dine In<span className="brand-dot">.</span></div>
          <span className="auth-eyebrow">WORKSPACE ACCESS</span>
          <h2>{role ? `${role} sign in` : "Choose your role"}</h2>
          <p className="auth-subtitle">
            {role
              ? "Enter the four-digit role PIN."
              : name
                ? `Owner account: ${name}. Select the staff role signing in.`
                : "Select the staff role signing in."}
          </p>
          <form onSubmit={continueToWorkspace}>
            {!role ? (
              <div className="role-choice-list" role="radiogroup" aria-label="Choose your workspace role">
                {roles.map((entry) => (
                  <button
                    className="role-choice"
                    type="button"
                    role="radio"
                    aria-checked={false}
                    key={entry.name}
                    onClick={() => { setRole(entry.name); setPin(""); setError(""); }}
                  >
                    <span className="role-choice-icon" aria-hidden="true">{entry.icon}</span>
                    <span className="role-choice-copy"><b>{entry.name}</b><small>{entry.description}</small></span>
                    <span className="role-choice-check" aria-hidden="true" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="role-pin-entry">
                <div className="role-pin-dots" role="status" aria-label={`${pin.length} of 4 PIN digits entered`}>
                  {[0, 1, 2, 3].map((index) => <span className={pin.length > index ? "filled" : ""} key={index} />)}
                </div>
                <div className="role-keypad" aria-label="PIN keypad">
                  {keypadDigits.map((digit) => (
                    <button className="role-key" type="button" key={digit} disabled={pin.length === 4 || busy} onClick={() => appendDigit(digit)}>{digit}</button>
                  ))}
                  <button className="role-key role-key-action" type="button" disabled={!pin.length || busy} onClick={() => { setPin(""); setError(""); }}>Clear</button>
                  <button className="role-key" type="button" disabled={pin.length === 4 || busy} onClick={() => appendDigit("0")}>0</button>
                  <button className="role-key role-key-action" type="button" disabled={!pin.length || busy} aria-label="Delete last digit" onClick={() => { setPin((current) => current.slice(0, -1)); setError(""); }}>Delete</button>
                </div>
                <button className="role-back-button" type="button" disabled={busy} onClick={() => { setRole(null); setPin(""); setError(""); }}>Choose a different role</button>
              </div>
            )}
            {error && <p className="auth-error" role="alert">{error}</p>}
            {role && <button className="primary-button auth-submit" type="submit" disabled={busy || pin.length !== 4}>
              {busy ? "Checking PIN..." : "Continue"}<span aria-hidden="true">-&gt;</span>
            </button>}
          </form>
          <p className="auth-privacy">Each role starts with PIN 1234. A Manager can change role PINs.</p>
        </div>
      </section>
    </main>
  );
}
