"use client";

import Link from "next/link";
import type { Session } from "next-auth";
import { signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Users,
  WalletCards,
} from "lucide-react";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Etudiants", href: "/etudiants", icon: Users },
  { label: "Nouvelle inscription", href: "/etudiants/nouveau", icon: PlusCircle },
  { label: "Presences", href: "/presences", icon: CalendarCheck },
  { label: "Planning", href: "/planning", icon: CalendarDays },
  { label: "Classes", href: "/classes", icon: BookOpen },
  { label: "Enseignants", href: "/enseignants", icon: GraduationCap },
  { label: "Inscriptions en ligne", href: "/inscriptions", icon: ClipboardList },
  { label: "Paiements", href: "/paiements-enseignants", icon: WalletCards },
];

type AdminShellProps = {
  children: React.ReactNode;
  session: Session | null;
};

export function AdminShell({ children, session }: AdminShellProps) {
  const pathname = usePathname();

  return (
    <div className="grid min-h-screen grid-cols-[232px_1fr] bg-[var(--background)] text-[var(--foreground)] max-lg:grid-cols-1">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[var(--brand-gold)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--brand-navy)]"
      >
        Aller au contenu
      </a>
      <aside className="sticky top-0 flex h-screen flex-col bg-[linear-gradient(180deg,#0d1f3c_0%,#122a4f_58%,#0b1830_100%)] px-4 py-5 text-white shadow-xl shadow-slate-900/10 max-lg:hidden">
        <Link href="/dashboard" prefetch={false} className="mb-7 flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-md bg-[var(--brand-gold)] text-base font-bold text-[var(--brand-navy)] shadow-lg shadow-amber-500/20">
            KA
          </div>
          <div>
            <p className="text-sm font-semibold">Twenty Academy</p>
            <p className="text-xs text-sky-100">KAIS</p>
          </div>
        </Link>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-sm transition duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-gold)] ${
                  active
                    ? "bg-white/14 text-white shadow-inner"
                    : "text-slate-300 hover:bg-white/10 hover:translate-x-0.5 hover:text-white"
                }`}
              >
                <item.icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-md border border-white/10 bg-white/10 p-3 shadow-inner">
          <p className="text-xs uppercase tracking-wide text-sky-100">Session</p>
          <p className="mt-1 text-sm font-semibold">{session?.user?.name ?? "Admin"}</p>
          <p className="truncate text-xs text-slate-300">{session?.user?.email}</p>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="mt-4 flex h-9 w-full items-center justify-center gap-2 rounded-md border border-white/15 text-sm text-slate-100 hover:bg-white/10"
          >
            <LogOut className="size-4" />
            Deconnexion
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <div className="border-b border-[var(--line)] bg-[var(--surface)] px-5 py-3 shadow-sm lg:hidden">
          <div className="flex items-center justify-between">
            <Link href="/dashboard" prefetch={false} className="font-semibold">Twenty Academy KAIS</Link>
            <Link
              href="/etudiants/nouveau"
              prefetch={false}
              className="rounded-md bg-[var(--brand-gold)] px-3 py-2 text-sm font-semibold text-[var(--brand-navy)]"
            >
              Inscription
            </Link>
          </div>
          <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className={`shrink-0 rounded-md border px-3 py-2 text-sm ${
                  pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
                    ? "border-[var(--brand-blue)] bg-blue-50 text-[var(--brand-blue)]"
                    : "border-[var(--line)]"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div id="main-content" className="min-w-0">
          {children}
        </div>
      </div>
    </div>
  );
}
