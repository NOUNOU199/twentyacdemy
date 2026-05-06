import Link from "next/link";
import {
  Bell,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Search,
  Users,
} from "lucide-react";
import { SubscriptionStatus } from "@/generated/prisma/client";
import { formatDa, formatDate, fullName } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";
import { statusClasses, statusLabel } from "@/lib/status";
import { expireOverdueSubscriptions } from "@/lib/subscriptions";

export const dynamic = "force-dynamic";

async function getDashboardData() {
  const prisma = getPrisma();
  await expireOverdueSubscriptions(prisma);
  const today = new Date();
  const inSevenDays = new Date(today);
  inSevenDays.setDate(today.getDate() + 7);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);

  const [
    activeStudents,
    expiringSoon,
    expired,
    pendingRegistrations,
    monthPayments,
    classesCount,
    teachersCount,
    recentSubscriptions,
    teachers,
    onlineRegistrations,
  ] = await Promise.all([
    prisma.student.count({
      where: {
        isActive: true,
        subscriptions: {
          some: {
            status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] },
          },
        },
      },
    }),
    prisma.subscription.count({
      where: {
        student: { isActive: true },
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] },
        expirationDate: { lte: inSevenDays, gte: today },
      },
    }),
    prisma.subscription.count({
      where: {
        student: { isActive: true },
        OR: [
          { status: SubscriptionStatus.EXPIRED },
          { expirationDate: { lt: today } },
          { remainingSessions: { lte: 0 } },
        ],
      },
    }),
    prisma.onlineRegistration.count({ where: { status: "EN_ATTENTE" } }),
    prisma.studentPayment.aggregate({
      where: { paidAt: { gte: monthStart, lte: monthEnd } },
      _sum: { amount: true },
    }),
    prisma.class.count({ where: { isActive: true } }),
    prisma.teacher.count({ where: { isActive: true } }),
    prisma.subscription.findMany({
      where: { student: { isActive: true } },
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        student: true,
        class: {
          include: {
            module: true,
            level: true,
            teacher: true,
          },
        },
      },
    }),
    prisma.teacher.findMany({
      where: { isActive: true },
      include: {
        classes: {
          include: {
            _count: {
              select: {
                subscriptions: {
                  where: {
                    startDate: { lte: monthEnd },
                    expirationDate: { gte: monthStart },
                    status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRES_SOON] },
                    student: { isActive: true },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    }),
    prisma.onlineRegistration.findMany({
      take: 3,
      where: { status: "EN_ATTENTE" },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const payrollPreview = teachers
    .map((teacher) => {
      const classes = teacher.classes.map((classItem) => {
        const activeSubscriptions = classItem._count.subscriptions;
        const due = activeSubscriptions * Number(classItem.teacherRatePerStudent);

        return {
          activeSubscriptions,
          due,
        };
      });

      return {
        teacher: fullName(teacher),
        classesCount: teacher.classes.length,
        studentsCount: classes.reduce((sum, item) => sum + item.activeSubscriptions, 0),
        due: classes.reduce((sum, item) => sum + item.due, 0),
      };
    })
    .filter((item) => item.due > 0)
    .slice(0, 4);

  return {
    activeStudents,
    expiringSoon,
    expired,
    pendingRegistrations,
    monthRevenue: Number(monthPayments._sum.amount ?? 0),
    classesCount,
    teachersCount,
    recentSubscriptions,
    payrollPreview,
    onlineRegistrations,
  };
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  const metrics = [
    {
      label: "Etudiants actifs",
      value: data.activeStudents,
      detail: "avec abonnement valide",
      icon: Users,
      tone: "text-[var(--brand-blue)]",
    },
    {
      label: "Expirent sous 7 jours",
      value: data.expiringSoon,
      detail: "a surveiller",
      icon: Bell,
      tone: "text-[var(--brand-gold)]",
    },
    {
      label: "Abonnements expires",
      value: data.expired,
      detail: "renouvellement requis",
      icon: CalendarCheck,
      tone: "text-[var(--brand-red)]",
    },
    {
      label: "Inscriptions en attente",
      value: data.pendingRegistrations,
      detail: "validation admin",
      icon: ClipboardList,
      tone: "text-[var(--brand-green)]",
    },
  ];

  return (
    <main className="min-h-screen">
      <header className="flex h-16 items-center justify-between border-b border-[var(--line)] bg-white px-7 max-sm:h-auto max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:px-4 max-sm:py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
            Gestion scolaire
          </p>
          <h1 className="text-xl font-semibold">Tableau de bord</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/etudiants"
            prefetch={false}
            className="flex h-10 w-72 items-center gap-2 rounded-md border border-[var(--line)] bg-white px-3 text-sm text-[var(--muted)] max-sm:w-full"
          >
            <Search className="size-4" />
            Recherche etudiant, parent, classe
          </Link>
          <Link
            href="/etudiants/nouveau"
            prefetch={false}
            className="flex h-10 items-center gap-2 rounded-md bg-[var(--brand-gold)] px-4 text-sm font-semibold text-[var(--brand-navy)] shadow-sm"
          >
            <CheckCircle2 className="size-4" />
            Inscription
          </Link>
        </div>
      </header>

      <div className="space-y-6 px-7 py-6 max-sm:px-4">
        <section className="grid grid-cols-4 gap-4 max-xl:grid-cols-2 max-sm:grid-cols-1">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-[var(--muted)]">{metric.label}</p>
                <metric.icon className={`size-5 ${metric.tone}`} />
              </div>
              <p className="mt-3 text-3xl font-semibold">{metric.value}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{metric.detail}</p>
            </div>
          ))}
        </section>

        <section className="grid grid-cols-[1fr_380px] gap-5 max-xl:grid-cols-1">
          <div className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <div>
                <h2 className="font-semibold">Etudiants recents</h2>
                <p className="text-sm text-[var(--muted)]">
                  Donnees lues depuis PostgreSQL avec Prisma
                </p>
              </div>
              <Link
                href="/etudiants"
                prefetch={false}
                className="rounded-md border border-[var(--line)] px-3 py-2 text-sm font-medium"
              >
                Voir tout
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Etudiant</th>
                    <th className="px-5 py-3 font-semibold">Classe</th>
                    <th className="px-5 py-3 font-semibold">Expiration</th>
                    <th className="px-5 py-3 font-semibold">Statut</th>
                    <th className="px-5 py-3 font-semibold">Seances</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentSubscriptions.map((subscription) => {
                    const progress = Math.max(
                      0,
                      Math.round((subscription.remainingSessions / subscription.totalSessions) * 100),
                    );

                    return (
                      <tr key={subscription.id} className="border-t border-[var(--line)]">
                        <td className="px-5 py-4">
                          <Link
                            href={`/etudiants/${subscription.studentId}`}
                            prefetch={false}
                            className="font-semibold hover:text-[var(--brand-blue)]"
                          >
                            {fullName(subscription.student)}
                          </Link>
                          <p className="text-xs text-[var(--muted)]">
                            parent: {subscription.student.parentName}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium">
                            {subscription.class.module.name} - {subscription.class.level.name}
                          </p>
                          <p className="text-xs text-[var(--muted)]">
                            Pr. {fullName(subscription.class.teacher)}
                          </p>
                        </td>
                        <td className="px-5 py-4 font-mono text-xs">
                          {formatDate(subscription.expirationDate)}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${statusClasses(subscription.status)}`}>
                            {statusLabel(subscription.status)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-24 rounded-full bg-slate-100">
                              <div
                                className="h-2 rounded-full bg-[var(--brand-blue)]"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs">
                              {subscription.remainingSessions} / {subscription.totalSessions}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
              <div className="border-b border-[var(--line)] px-5 py-4">
                <h2 className="font-semibold">Paiements enseignants</h2>
                <p className="text-sm text-[var(--muted)]">Apercu du mois courant</p>
              </div>
              <div className="divide-y divide-[var(--line)]">
                {data.payrollPreview.map((item) => (
                  <div key={item.teacher} className="px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{item.teacher}</p>
                        <p className="text-sm text-[var(--muted)]">
                          {item.classesCount} classes - {item.studentsCount} eleves actifs
                        </p>
                      </div>
                      <p className="font-mono text-sm font-semibold">{formatDa(item.due)}</p>
                    </div>
                  </div>
                ))}
                {data.payrollPreview.length === 0 ? (
                  <p className="px-5 py-4 text-sm text-[var(--muted)]">
                    Aucun paiement enseignant a calculer.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--line)] bg-white shadow-sm">
              <div className="border-b border-[var(--line)] px-5 py-4">
                <h2 className="font-semibold">Inscriptions en ligne</h2>
                <p className="text-sm text-[var(--muted)]">Demandes a valider</p>
              </div>
              <div className="divide-y divide-[var(--line)]">
                {data.onlineRegistrations.map((item) => (
                  <Link
                    key={item.id}
                    href="/inscriptions"
                    prefetch={false}
                    className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50"
                  >
                    <div>
                      <p className="font-semibold">{item.firstName} {item.lastName}</p>
                      <p className="text-sm text-[var(--muted)]">{item.schoolLevel}</p>
                    </div>
                    <p className="font-mono text-xs text-[var(--muted)]">{item.parentPhone}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-3 gap-4 max-lg:grid-cols-1">
          <div className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <CreditCard className="size-5 text-[var(--brand-green)]" />
            <h2 className="mt-3 font-semibold">Encaissements du mois</h2>
            <p className="mt-1 font-mono text-2xl font-semibold">{formatDa(data.monthRevenue)}</p>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <BookOpen className="size-5 text-[var(--brand-blue)]" />
            <h2 className="mt-3 font-semibold">Classes actives</h2>
            <p className="mt-1 font-mono text-2xl font-semibold">{data.classesCount}</p>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-white p-5 shadow-sm">
            <GraduationCap className="size-5 text-[var(--brand-gold)]" />
            <h2 className="mt-3 font-semibold">Enseignants actifs</h2>
            <p className="mt-1 font-mono text-2xl font-semibold">{data.teachersCount}</p>
          </div>
        </section>
      </div>
    </main>
  );
}
