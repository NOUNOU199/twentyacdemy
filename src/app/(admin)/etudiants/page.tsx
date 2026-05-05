import Link from "next/link";
import { PlusCircle, Search } from "lucide-react";
import { getPrisma } from "@/lib/prisma";
import { formatDate, fullName } from "@/lib/format";
import { statusClasses, statusLabel } from "@/lib/status";

export const dynamic = "force-dynamic";

type StudentsPageProps = {
  searchParams?: Promise<{ q?: string }>;
};

export default async function StudentsPage({ searchParams }: StudentsPageProps) {
  const params = (await searchParams) ?? {};
  const q = params.q?.trim() ?? "";
  const prisma = getPrisma();

  const students = await prisma.student.findMany({
    where: q
      ? {
          OR: [
            { firstName: { contains: q, mode: "insensitive" } },
            { lastName: { contains: q, mode: "insensitive" } },
            { parentName: { contains: q, mode: "insensitive" } },
            { parentPhone: { contains: q, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: {
      subscriptions: {
        take: 1,
        orderBy: { createdAt: "desc" },
        include: {
          class: {
            include: {
              module: true,
              level: true,
              teacher: true,
            },
          },
        },
      },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  return (
    <main>
      <header className="flex items-center justify-between border-b border-[var(--line)] bg-white px-7 py-5 max-sm:flex-col max-sm:items-stretch max-sm:gap-4 max-sm:px-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
            Gestion des etudiants
          </p>
          <h1 className="text-xl font-semibold">Etudiants</h1>
        </div>
        <Link
          href="/etudiants/nouveau"
          prefetch={false}
          className="flex h-10 items-center justify-center gap-2 rounded-md bg-[var(--brand-gold)] px-4 text-sm font-semibold text-[var(--brand-navy)]"
        >
          <PlusCircle className="size-4" />
          Nouvel etudiant
        </Link>
      </header>

      <section className="space-y-5 px-7 py-6 max-sm:px-4">
        <form className="flex max-w-xl items-center gap-2 rounded-lg border border-[var(--line)] bg-white px-3 py-2 shadow-sm">
          <Search className="size-4 text-[var(--muted)]" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Rechercher nom, parent, telephone..."
            className="h-9 flex-1 bg-transparent text-sm outline-none"
          />
          <button className="rounded-md bg-[var(--brand-navy)] px-3 py-2 text-sm font-semibold text-white">
            Chercher
          </button>
        </form>

        <div className="overflow-hidden rounded-lg border border-[var(--line)] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-5 py-3">Etudiant</th>
                  <th className="px-5 py-3">Parent</th>
                  <th className="px-5 py-3">Derniere classe</th>
                  <th className="px-5 py-3">Expiration</th>
                  <th className="px-5 py-3">Statut</th>
                  <th className="px-5 py-3">Seances</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const latestSubscription = student.subscriptions[0];

                  return (
                    <tr key={student.id} className="border-t border-[var(--line)]">
                      <td className="px-5 py-4">
                        <Link
                          href={`/etudiants/${student.id}`}
                          prefetch={false}
                          className="font-semibold hover:text-[var(--brand-blue)]"
                        >
                          {fullName(student)}
                        </Link>
                        <p className="text-xs text-[var(--muted)]">{student.schoolLevel}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium">{student.parentName}</p>
                        <p className="font-mono text-xs text-[var(--muted)]">{student.parentPhone}</p>
                      </td>
                      <td className="px-5 py-4">
                        {latestSubscription ? (
                          <>
                            <p className="font-medium">
                              {latestSubscription.class.module.name} - {latestSubscription.class.level.name}
                            </p>
                            <p className="text-xs text-[var(--muted)]">
                              Pr. {fullName(latestSubscription.class.teacher)}
                            </p>
                          </>
                        ) : (
                          <span className="text-[var(--muted)]">Aucun abonnement</span>
                        )}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs">
                        {latestSubscription ? formatDate(latestSubscription.expirationDate) : "-"}
                      </td>
                      <td className="px-5 py-4">
                        {latestSubscription ? (
                          <span className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${statusClasses(latestSubscription.status)}`}>
                            {statusLabel(latestSubscription.status)}
                          </span>
                        ) : (
                          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
                            Sans abonnement
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs">
                        {latestSubscription
                          ? `${latestSubscription.remainingSessions} / ${latestSubscription.totalSessions}`
                          : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
