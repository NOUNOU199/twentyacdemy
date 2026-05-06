"use client";

import { AlertTriangle, RefreshCcw } from "lucide-react";

type AdminErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function AdminErrorPage({ error, reset }: AdminErrorPageProps) {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-5 py-8">
      <section className="w-full max-w-2xl rounded-xl border border-red-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700">
            <AlertTriangle className="size-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
              Probleme detecte
            </p>
            <h1 className="mt-1 text-2xl font-semibold">
              L&apos;operation n&apos;a pas pu etre terminee
            </h1>
            <p className="mt-3 rounded-lg border border-red-100 bg-red-50 p-3 text-sm leading-6 text-red-800">
              {error.message || "Une erreur inconnue est arrivee. Rechargez la page puis reessayez."}
            </p>
            <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-[var(--muted)]">
              <p className="font-semibold text-[var(--ink)]">Que verifier ?</p>
              <p>
                La date choisie, la classe selectionnee, le solde de seances, le montant saisi,
                et si l&apos;element n&apos;a pas deja ete valide ou supprime par une autre action.
              </p>
              {error.digest ? (
                <p className="mt-2 font-mono text-xs">Reference technique: {error.digest}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={reset}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--brand-navy)] px-4 text-sm font-semibold text-white"
            >
              <RefreshCcw className="size-4" />
              Reessayer
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
