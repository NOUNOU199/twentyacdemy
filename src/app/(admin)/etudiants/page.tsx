import Link from "next/link";
import { PlusCircle, Search, Trash2 } from "lucide-react";
import { archiveStudent } from "@/app/(admin)/etudiants/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { getPrisma } from "@/lib/prisma";
import { formatDate, fullName } from "@/lib/format";
import { statusClasses, statusLabel } from "@/lib/status";
import { expireOverdueSubscriptions } from "@/lib/subscriptions";

export const dynamic = "force-dynamic";

type StudentsPageProps = {
  searchParams?: Promise<{ q?: string; level?: string; page?: string }>;
};

const pageSize = 25;

function studentsPageHref({
  page,
  q,
  level,
}: {
  page: number;
  q: string;
  level: string;
}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (level) params.set("level", level);
  if (page > 1) params.set("page", String(page));

  return `/etudiants${params.toString() ? `?${params.toString()}` : ""}`;
}

export default async function StudentsPage({ searchParams }: StudentsPageProps) {
  const params = (await searchParams) ?? {};
  const q = params.q?.trim() ?? "";
  const selectedLevel = params.level?.trim() ?? "";
  const currentPage = Math.max(1, Number(params.page ?? 1) || 1);
  const prisma = getPrisma();
  await expireOverdueSubscriptions(prisma);

  const where = {
    isActive: true,
    ...(selectedLevel ? { schoolLevel: selectedLevel } : {}),
    ...(q
      ? {
          OR: [
            { firstName: { contains: q, mode: "insensitive" as const } },
            { lastName: { contains: q, mode: "insensitive" as const } },
            { parentName: { contains: q, mode: "insensitive" as const } },
            { parentPhone: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [students, totalStudents, levels] = await Promise.all([
    prisma.student.findMany({
      where,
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
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    }),
    prisma.student.count({ where }),
    prisma.level.findMany({
      where: { isActive: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalStudents / pageSize));

  return (
    <main>
      <header className="flex items-center justify-between border-b border-[var(--line)] bg-white px-5 py-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-4 max-sm:px-4">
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

      <section className="space-y-4 px-5 py-4 max-sm:px-4">
        <form className="grid grid-cols-[1fr_220px_auto] gap-2 rounded-lg border border-[var(--line)] bg-white px-3 py-2 shadow-sm max-lg:grid-cols-1">
          <label className="flex items-center gap-2">
            <Search className="size-4 text-[var(--muted)]" />
            <span className="sr-only">Recherche</span>
            <input
              name="q"
              defaultValue={q}
              placeholder="Rechercher nom, parent, telephone..."
              className="h-9 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <label className="sr-only" htmlFor="level-filter">
            Filtrer par niveau
          </label>
          <select
            id="level-filter"
            name="level"
            defaultValue={selectedLevel}
            className="h-9 rounded-md border border-[var(--line)] bg-white px-3 text-sm"
          >
            <option value="">Tous les niveaux</option>
            {levels.map((level) => (
              <option key={level.id} value={level.name}>
                {level.name}
              </option>
            ))}
          </select>
          <button className="rounded-md bg-[var(--brand-navy)] px-4 py-2 text-sm font-semibold text-white">
            Filtrer
          </button>
        </form>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--muted)]">
          <span>
            {totalStudents} etudiant(s) - page {currentPage} / {totalPages}
          </span>
          <div className="flex gap-2">
            <Link
              href={studentsPageHref({ page: currentPage - 1, q, level: selectedLevel })}
              prefetch={false}
              aria-disabled={currentPage <= 1}
              className={`rounded-md border border-[var(--line)] px-3 py-2 font-semibold ${
                currentPage <= 1 ? "pointer-events-none opacity-40" : "hover:bg-white"
              }`}
            >
              Precedent
            </Link>
            <Link
              href={studentsPageHref({ page: currentPage + 1, q, level: selectedLevel })}
              prefetch={false}
              aria-disabled={currentPage >= totalPages}
              className={`rounded-md border border-[var(--line)] px-3 py-2 font-semibold ${
                currentPage >= totalPages ? "pointer-events-none opacity-40" : "hover:bg-white"
              }`}
            >
              Suivant
            </Link>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-[var(--line)] bg-white shadow-sm">
          <div className="overflow-x-auto max-md:hidden">
            <table className="w-full min-w-[860px] border-collapse text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">Etudiant</th>
                  <th className="px-4 py-3">Parent</th>
                  <th className="px-4 py-3">Derniere classe</th>
                  <th className="px-4 py-3">Expiration</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Seances</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const latestSubscription = student.subscriptions[0];

                  return (
                    <tr key={student.id} className="border-t border-[var(--line)]">
                      <td className="px-4 py-3">
                        <Link
                          href={`/etudiants/${student.id}`}
                          prefetch={false}
                          className="font-semibold hover:text-[var(--brand-blue)]"
                        >
                          {fullName(student)}
                        </Link>
                        <p className="text-xs text-[var(--muted)]">{student.schoolLevel}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{student.parentName}</p>
                        <p className="font-mono text-xs text-[var(--muted)]">{student.parentPhone}</p>
                      </td>
                      <td className="px-4 py-3">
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
                      <td className="px-4 py-3 font-mono text-xs">
                        {latestSubscription ? formatDate(latestSubscription.expirationDate) : "-"}
                      </td>
                      <td className="px-4 py-3">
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
                      <td className="px-4 py-3 font-mono text-xs">
                        {latestSubscription
                          ? `${latestSubscription.remainingSessions} / ${latestSubscription.totalSessions}`
                          : "-"}
                      </td>
                      <td className="px-4 py-3">
                        <form action={archiveStudent} className="flex justify-end">
                          <input type="hidden" name="studentId" value={student.id} />
                          <ConfirmSubmitButton
                            title="Supprimer cet etudiant ?"
                            message="L'etudiant sera archive et masque des listes actives. Son historique reste conserve."
                            confirmLabel="Supprimer"
                            className="grid size-9 place-items-center rounded-md border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="size-4" />
                          </ConfirmSubmitButton>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="divide-y divide-[var(--line)] md:hidden">
            {students.map((student) => {
              const latestSubscription = student.subscriptions[0];

              return (
                <article
                  key={student.id}
                  className="p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/etudiants/${student.id}`} prefetch={false} className="min-w-0">
                      <p className="font-semibold">{fullName(student)}</p>
                      <p className="text-xs text-[var(--muted)]">{student.schoolLevel}</p>
                    </Link>
                    <form action={archiveStudent}>
                      <input type="hidden" name="studentId" value={student.id} />
                      <ConfirmSubmitButton
                        title="Supprimer cet etudiant ?"
                        message="L'etudiant sera archive et masque des listes actives. Son historique reste conserve."
                        confirmLabel="Supprimer"
                        className="grid size-9 place-items-center rounded-md border border-red-200 bg-red-50 text-red-700"
                      >
                        <Trash2 className="size-4" />
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Parent: {student.parentName} - {student.parentPhone}
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {latestSubscription
                      ? `${latestSubscription.class.module.name} - ${latestSubscription.class.level.name}`
                      : "Aucun abonnement"}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--muted)]">
                    Seances: {latestSubscription
                      ? `${latestSubscription.remainingSessions}/${latestSubscription.totalSessions}`
                      : "-"}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
