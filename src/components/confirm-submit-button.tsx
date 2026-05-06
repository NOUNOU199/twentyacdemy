"use client";

import { useId, useRef, useState } from "react";

type ConfirmSubmitButtonProps = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  className?: string;
  children: React.ReactNode;
};

export function ConfirmSubmitButton({
  title,
  message,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  className,
  children,
}: ConfirmSubmitButtonProps) {
  const titleId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(true)}
        className={className}
      >
        {children}
      </button>

      {isOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-md rounded-xl border border-[var(--line)] bg-white p-5 shadow-2xl"
          >
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{message}</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="min-h-11 rounded-md border border-[var(--line)] bg-white px-4 text-sm font-semibold hover:bg-slate-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  buttonRef.current?.form?.requestSubmit();
                }}
                className="min-h-11 rounded-md bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
