"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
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
  { label: "Paiements enseignants", href: "/paiements-enseignants", icon: WalletCards },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <div className="grid min-h-screen grid-cols-[250px_1fr] bg-[var(--background)] text-[var(--foreground)] max-lg:grid-cols-1">
      <aside className="flex flex-col bg-[var(--brand-navy)] px-5 py-6 text-white max-lg:hidden">
        <Link href="/dashboard" className="mb-10 flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-lg bg-[var(--brand-gold)] text-base font-bold text-[var(--brand-navy)]">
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
                className={`flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-sm transition ${
                  active
                    ? "bg-white/12 text-white"
                    : "text-slate-300 hover:bg-white/8 hover:text-white"
                }`}
              >
                <item.icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-lg border border-white/10 bg-white/8 p-4">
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
        <div className="border-b border-[var(--line)] bg-white px-5 py-3 lg:hidden">
          <div className="flex items-center justify-between">
            <Link href="/dashboard" className="font-semibold">Twenty Academy KAIS</Link>
            <Link
              href="/etudiants/nouveau"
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
                className="shrink-0 rounded-md border border-[var(--line)] px-3 py-2 text-sm"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        {children}
      </div>
    </div>
  );
}
