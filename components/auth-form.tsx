"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isSignup = mode === "signup";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          name: form.get("name"),
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not sign you in.");
      router.replace("/orders");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story" aria-label="Dine In point of sale">
        <Link href="/login" className="brand auth-brand">
          <span className="brand-mark">d</span>
          <span>Dine In<span className="brand-dot">.</span><small>RESTAURANT POS</small></span>
        </Link>
        <div className="auth-story-copy">
          <span className="auth-eyebrow">A calmer way to run service</span>
          <h1>Every table.<br />Every detail.<br /><em>In sync.</em></h1>
          <p>Orders, floor plan, kitchen, and checkout in one thoughtful workspace.</p>
        </div>
        <div className="auth-story-bottom"><span className="auth-orbit">✳</span> Made for the rhythm of hospitality</div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-mobile-brand">Dine In<span className="brand-dot">.</span></div>
          <span className="auth-eyebrow">{isSignup ? "GET STARTED" : "WELCOME BACK"}</span>
          <h2>{isSignup ? "Create your account" : "Log in to your workspace"}</h2>
          <p className="auth-subtitle">{isSignup ? "Set up your restaurant workspace in a few steps." : "Pick up right where your service left off."}</p>
          <form className="auth-fields" onSubmit={submit}>
            {isSignup && <label>Your name<input name="name" autoComplete="name" placeholder="Alex Morgan" required maxLength={80} /></label>}
            <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@restaurant.com" required /></label>
            <label>Password<input name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} placeholder="At least 8 characters" required minLength={8} /></label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : isSignup ? "Create account" : "Log in"}<span aria-hidden="true">↗</span></button>
          </form>
          <p className="auth-switch">{isSignup ? "Already have an account?" : "New to Dine In?"} <Link href={isSignup ? "/login" : "/signup"}>{isSignup ? "Log in" : "Sign up"}</Link></p>
          <p className="auth-privacy">Your account details are encrypted and stored securely.</p>
        </div>
      </section>
    </main>
  );
}
