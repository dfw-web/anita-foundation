"use client";

import { useState, type FormEvent } from "react";
import { browserClient } from "@/lib/supabase-browser";
import { inputClass, Panel } from "./ui";

export function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const { error } = await browserClient().auth.signInWithPassword({
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
    });
    setBusy(false);
    if (error) {
      setError(
        error.message.toLowerCase().includes("invalid")
          ? "That email or password is not right. Please try again."
          : "We could not log you in. Please check your internet connection and try again.",
      );
    }
  }

  return (
    <Panel title="Staff login">
      <form onSubmit={onSubmit} className="space-y-6">
        <div>
          <label htmlFor="email" className="text-lg font-bold">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="password" className="text-lg font-bold">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={inputClass}
          />
        </div>
        {error && (
          <p role="alert" className="rounded-2xl border-2 border-sky-ink p-4 font-bold">
            {error}
          </p>
        )}
        <button type="submit" className="btn w-full" disabled={busy}>
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>
    </Panel>
  );
}
