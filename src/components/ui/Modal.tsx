"use client";

import { ReactNode, useEffect, useId, useRef } from "react";

/** <dialog> nativo: prende o foco, fecha com Esc e devolve o foco a quem abriu. */
export function Modal({
  aberto,
  aoFechar,
  titulo,
  children,
}: {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (aberto && !dialogo?.open) dialogo?.showModal();
    if (!aberto && dialogo?.open) dialogo.close();
  }, [aberto]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      onClick={(e) => {
        if (e.target === e.currentTarget) aoFechar();
      }}
      className="janela bg-papel text-tinta"
    >
      {aberto && (
        <div className="p-5 sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 id={idTitulo} className="font-display text-2xl font-bold">
              {titulo}
            </h2>
            <button
              type="button"
              onClick={aoFechar}
              aria-label="Fechar"
              className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-papel-3"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.5" />
              </svg>
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
