const cards = Array.from({ length: 4 }, (_, index) => index);
const rows = Array.from({ length: 6 }, (_, index) => index);

export default function AdminLoading() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-[var(--line)] bg-white px-7 py-5 max-sm:px-4">
        <div className="h-3 w-28 animate-pulse rounded-full bg-blue-100" />
        <div className="mt-3 h-6 w-56 animate-pulse rounded-md bg-slate-100" />
        <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded-md bg-slate-100" />
      </header>

      <section className="space-y-5 px-7 py-6 max-sm:px-4">
        <div className="grid grid-cols-4 gap-4 max-xl:grid-cols-2 max-sm:grid-cols-1">
          {cards.map((card) => (
            <div key={card} className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
              <div className="h-4 w-32 animate-pulse rounded-md bg-slate-100" />
              <div className="mt-4 h-8 w-20 animate-pulse rounded-md bg-blue-100" />
              <div className="mt-3 h-3 w-24 animate-pulse rounded-md bg-slate-100" />
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <div className="h-5 w-48 animate-pulse rounded-md bg-slate-100" />
            <div className="mt-2 h-3 w-72 max-w-full animate-pulse rounded-md bg-slate-100" />
          </div>
          <div className="divide-y divide-[var(--line)]">
            {rows.map((row) => (
              <div key={row} className="grid grid-cols-[1fr_180px_120px] gap-4 px-5 py-4 max-lg:grid-cols-1">
                <div className="space-y-2">
                  <div className="h-4 w-52 animate-pulse rounded-md bg-slate-100" />
                  <div className="h-3 w-36 animate-pulse rounded-md bg-slate-100" />
                </div>
                <div className="h-4 w-32 animate-pulse rounded-md bg-blue-100" />
                <div className="h-4 w-20 animate-pulse rounded-md bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
