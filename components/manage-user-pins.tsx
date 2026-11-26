"use client";

import { useEffect, useState, type FormEvent } from "react";

const roles = ["Manager", "Cashier", "Waiter", "Kitchen"] as const;
type StaffRole = (typeof roles)[number];

export default function ManageUserPins({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [pins, setPins] = useState<Record<StaffRole, string>>({ Manager: "", Cashier: "", Waiter: "", Kitchen: "" });
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/auth/manager-settings")
      .then(async (response) => {
        const data = (await response.json()) as { error?: string };
        if (!response.ok) throw new Error(data.error ?? "Could not load manager settings.");
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not load manager settings.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [open]);

  async function saveSettings(body: { role: StaffRole; pin: string } | { newOwnerPassword: string }, label: string) {
    setSaving(label);
    setError("");
    setStatus("");
    try {
      const response = await fetch("/api/auth/manager-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save manager settings.");
      setStatus(label === "password" ? "Owner password updated successfully." : `${label} PIN updated successfully.`);
      if (label === "password") {
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPins((current) => ({ ...current, [label]: "" }));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save manager settings.");
    } finally {
      setSaving("");
    }
  }

  function saveOwnerPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword.length < 8) {
      setError("The owner password must contain at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The new owner passwords do not match.");
      return;
    }
    void saveSettings({ newOwnerPassword: newPassword }, "password");
  }

  if (!open) return null;

  return (
    <div className="pin-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="pin-dialog" role="dialog" aria-modal="true" aria-labelledby="pin-dialog-title">
        <header className="pin-dialog-header">
          <div><span className="auth-eyebrow">MANAGER SETTINGS</span><h2 id="pin-dialog-title">Staff roles & owner access</h2></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close manager settings">X</button>
        </header>
        <p className="pin-dialog-intro">Set the shared four-digit sign-in PIN for each staff role. New role PINs start at 1234.</p>
        {loading && <p className="pin-dialog-message">Loading settings...</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {status && <p className="pin-success" role="status">{status}</p>}
        <div className="pin-user-list">
          {roles.map((role) => (
            <div className="pin-user-row" key={role}>
              <div className="pin-user-info"><b>{role}</b><small>Role sign-in PIN</small></div>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                aria-label={`New ${role} role PIN`}
                placeholder="New PIN"
                maxLength={4}
                value={pins[role]}
                onChange={(event) => setPins((current) => ({ ...current, [role]: event.target.value.replace(/\D/g, "").slice(0, 4) }))}
              />
              <button className="secondary-button" type="button" disabled={loading || saving !== "" || pins[role].length !== 4} onClick={() => void saveSettings({ role, pin: pins[role] }, role)}>
                {saving === role ? "Saving..." : "Save"}
              </button>
            </div>
          ))}
        </div>
        <form className="owner-password-form" onSubmit={saveOwnerPassword}>
          <h3>Change owner password</h3>
          <label>New owner password<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></label>
          <label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>
          <button className="secondary-button" type="submit" disabled={loading || saving !== "" || newPassword.length < 8 || confirmPassword.length < 8}>
            {saving === "password" ? "Saving..." : "Update owner password"}
          </button>
        </form>
      </section>
    </div>
  );
}
