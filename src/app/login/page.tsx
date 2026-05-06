import { LoginForm } from "@/app/login/login-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--background)] px-4">
      <section className="w-full max-w-md rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-md bg-[var(--brand-gold)] text-lg font-bold text-[var(--brand-navy)] shadow-lg shadow-amber-500/20">
            KA
          </div>
          <div>
            <h1 className="text-xl font-semibold">Twenty Academy KAIS</h1>
            <p className="text-sm text-[var(--muted)]">Connexion administration</p>
          </div>
        </div>
        <LoginForm />
      </section>
    </main>
  );
}
