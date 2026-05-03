"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const response = await signIn("credentials", {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      redirect: false,
    });

    setLoading(false);

    if (response?.error) {
      setError("Email ou mot de passe incorrect.");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-sm font-medium" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          defaultValue="admin@twentyacademy.local"
          required
          className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3 outline-none focus:border-[var(--brand-blue)]"
        />
      </div>
      <div>
        <label className="text-sm font-medium" htmlFor="password">
          Mot de passe
        </label>
        <input
          id="password"
          name="password"
          type="password"
          defaultValue="twentyacademy2026"
          required
          className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3 outline-none focus:border-[var(--brand-blue)]"
        />
      </div>
      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
      <button
        type="submit"
        disabled={loading}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[var(--brand-gold)] font-semibold text-[var(--brand-navy)] disabled:opacity-60"
      >
        <LogIn className="size-4" />
        {loading ? "Connexion..." : "Se connecter"}
      </button>
    </form>
  );
}
