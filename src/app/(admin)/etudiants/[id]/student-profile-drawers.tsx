"use client";

import { useState } from "react";
import { CreditCard, RefreshCcw, UserRoundPen, X } from "lucide-react";
import { renewSubscription, updateStudent } from "@/app/(admin)/etudiants/actions";

type LevelOption = {
  id: string;
  name: string;
};

type ClassOption = {
  id: string;
  label: string;
  defaultAmount: number;
  defaultSessions: number;
};

type StudentEditor = {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  schoolLevel: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  notes: string;
  isActive: boolean;
};

type DrawerMode = "edit" | "class" | null;

type StudentProfileDrawersProps = {
  student: StudentEditor;
  levels: LevelOption[];
  classes: ClassOption[];
  today: string;
};

export function StudentProfileDrawers({
  student,
  levels,
  classes,
  today,
}: StudentProfileDrawersProps) {
  const [mode, setMode] = useState<DrawerMode>(null);
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? "");
  const selectedClass = classes.find((classItem) => classItem.id === selectedClassId) ?? classes[0];

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode("edit")}
          className="flex min-h-10 items-center gap-2 rounded-md border border-[var(--line)] bg-white px-3 text-sm font-semibold shadow-sm hover:bg-slate-50"
        >
          <UserRoundPen className="size-4 text-[var(--brand-blue)]" />
          Modifier info etudiant
        </button>
        <button
          type="button"
          onClick={() => setMode("class")}
          disabled={!student.isActive || classes.length === 0}
          className="flex min-h-10 items-center gap-2 rounded-md bg-[var(--brand-gold)] px-3 text-sm font-semibold text-[var(--brand-navy)] shadow-sm disabled:bg-slate-200"
        >
          <RefreshCcw className="size-4" />
          Ajouter a une classe
        </button>
      </div>

      {mode ? (
        <div className="fixed inset-0 z-50 bg-slate-950/25 backdrop-blur-sm" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Fermer"
            className="absolute inset-0 cursor-default"
            onClick={() => setMode(null)}
          />
          <aside className="drawer-slide relative ml-auto flex h-full w-full max-w-[480px] flex-col overflow-y-auto bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--line)] bg-white/95 px-5 py-4 backdrop-blur">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-blue)]">
                  {mode === "edit" ? "Informations etudiant" : "Nouvelle inscription"}
                </p>
                <h2 className="text-lg font-semibold">
                  {mode === "edit" ? "Modifier la fiche" : "Ajouter a une classe"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMode(null)}
                className="grid size-10 place-items-center rounded-md border border-[var(--line)] hover:bg-slate-50"
              >
                <X className="size-4" />
              </button>
            </div>

            {mode === "edit" ? (
              <form action={updateStudent} className="space-y-3 p-5">
                <input type="hidden" name="studentId" value={student.id} />
                <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
                  <label className="text-sm font-medium">
                    Prenom
                    <input name="firstName" required defaultValue={student.firstName} className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                  </label>
                  <label className="text-sm font-medium">
                    Nom
                    <input name="lastName" required defaultValue={student.lastName} className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                  </label>
                </div>
                <label className="block text-sm font-medium">
                  Date naissance
                  <input type="date" name="birthDate" required defaultValue={student.birthDate} className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                </label>
                <label className="block text-sm font-medium">
                  Niveau
                  <select name="schoolLevel" defaultValue={student.schoolLevel} required className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3">
                    {levels.map((level) => (
                      <option key={level.id} value={level.name}>
                        {level.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  Parent
                  <input name="parentName" required defaultValue={student.parentName} className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                </label>
                <label className="block text-sm font-medium">
                  Telephone
                  <input name="parentPhone" required defaultValue={student.parentPhone} className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                </label>
                <label className="block text-sm font-medium">
                  Email
                  <input type="email" name="parentEmail" defaultValue={student.parentEmail} className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                </label>
                <label className="block text-sm font-medium">
                  Notes
                  <textarea name="notes" rows={4} defaultValue={student.notes} className="mt-1 w-full rounded-md border border-[var(--line)] p-3" />
                </label>
                <button disabled={!student.isActive} className="h-11 w-full rounded-md bg-[var(--brand-blue)] font-semibold text-white disabled:bg-slate-300">
                  Enregistrer
                </button>
              </form>
            ) : (
              <form action={renewSubscription} className="space-y-3 p-5">
                <input type="hidden" name="studentId" value={student.id} />
                <label className="block text-sm font-medium">
                  Classe
                  <select
                    name="classId"
                    value={selectedClassId}
                    onChange={(event) => setSelectedClassId(event.target.value)}
                    className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3 text-sm"
                  >
                    {classes.map((classItem) => (
                      <option key={classItem.id} value={classItem.id}>
                        {classItem.label}
                      </option>
                    ))}
                    {classes.length === 0 ? (
                      <option value="">Aucune nouvelle classe disponible</option>
                    ) : null}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-medium">
                    Date debut
                    <input type="date" name="startDate" defaultValue={today} className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                  </label>
                  <label className="text-sm font-medium">
                    Date paiement
                    <input type="date" name="paidAt" defaultValue={today} className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                  </label>
                  <label className="text-sm font-medium">
                    Mois paye
                    <input type="number" name="durationMonths" defaultValue="1" min="1" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                  </label>
                  <label className="text-sm font-medium">
                    Seances
                    <input type="number" name="totalSessions" defaultValue={selectedClass?.defaultSessions ?? 12} min="1" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                  </label>
                  <label className="text-sm font-medium">
                    Montant paye DA
                    <input type="number" name="amountPaid" defaultValue={selectedClass?.defaultAmount ?? 0} min="0" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] px-3" />
                  </label>
                  <label className="text-sm font-medium">
                    Paiement
                    <select name="method" defaultValue="CASH" className="mt-1 h-11 w-full rounded-md border border-[var(--line)] bg-white px-3">
                      <option value="CASH">Especes</option>
                      <option value="TRANSFER">Virement</option>
                      <option value="CHECK">Cheque</option>
                    </select>
                  </label>
                </div>
                <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-[var(--brand-blue)]">
                  <p className="flex items-center gap-2 font-semibold">
                    <CreditCard className="size-4" />
                    Une classe = un paiement
                  </p>
                  <p className="mt-1">
                    La date paiement devient la derniere date de paiement pour cette classe.
                    Un mois apres cette date, l&apos;abonnement expire automatiquement et les seances restantes passent a zero.
                  </p>
                </div>
                <button
                  disabled={!student.isActive || classes.length === 0}
                  className="h-11 w-full rounded-md bg-[var(--brand-gold)] font-semibold text-[var(--brand-navy)] disabled:bg-slate-300"
                >
                  Ajouter et enregistrer paiement
                </button>
              </form>
            )}
          </aside>
        </div>
      ) : null}
    </>
  );
}
