import Link from "next/link";

export default function PublicRegistrationThanksPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--background)] px-4">
      <section className="max-w-md rounded-lg border border-[var(--line)] bg-white p-6 text-center shadow-sm">
        <div className="mx-auto grid size-12 place-items-center rounded-lg bg-emerald-50 font-bold text-emerald-700">
          OK
        </div>
        <h1 className="mt-4 text-2xl font-semibold">Demande envoyee</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Votre demande d&apos;inscription a ete enregistree. L&apos;administration vous contactera pour confirmer les horaires et le paiement.
        </p>
        <Link
          href="/inscription"
          className="mt-5 inline-flex h-10 items-center rounded-md border border-[var(--line)] px-4 text-sm font-semibold"
        >
          Nouvelle demande
        </Link>
      </section>
    </main>
  );
}
