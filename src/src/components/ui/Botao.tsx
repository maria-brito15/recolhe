import { ButtonHTMLAttributes, ReactNode } from "react";

type Variante = "primario" | "secundario" | "fantasma" | "perigo";
type Tamanho = "sm" | "md" | "lg";

interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanho?: Tamanho;
  carregando?: boolean;
  children: ReactNode;
}

const VARIANTES: Record<Variante, string> = {
  primario:
    "bg-lima text-creme hover:bg-lima-escura shadow-[0_1px_2px_rgba(70,103,27,0.25)]",
  secundario:
    "bg-transparent text-grafite border border-grafite-suave/40 hover:border-lima hover:text-lima-alta",
  fantasma: "bg-transparent text-grafite-suave hover:text-grafite hover:bg-creme-alto-2",
  perigo: "bg-vermelho text-creme hover:bg-vermelho/85",
};

const TAMANHOS: Record<Tamanho, string> = {
  sm: "text-sm px-3 py-1.5 rounded-md",
  md: "text-[0.95rem] px-4 py-2.5 rounded-lg",
  lg: "text-base px-6 py-3.5 rounded-lg",
};

export function Botao({
  variante = "primario",
  tamanho = "md",
  carregando = false,
  disabled,
  children,
  className = "",
  ...props
}: BotaoProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 ease-out disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] cursor-pointer ${VARIANTES[variante]} ${TAMANHOS[tamanho]} ${className}`}
      disabled={disabled || carregando}
      {...props}
    >
      {carregando && (
        <svg
          className="animate-spin h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-90"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}
