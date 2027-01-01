import Link from "next/link";
import { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";

type Variante = "primario" | "destaque" | "secundario" | "fantasma" | "perigo";
type Tamanho = "sm" | "md" | "lg";

interface Aparencia {
  variante?: Variante;
  tamanho?: Tamanho;
  className?: string;
}

const VARIANTES: Record<Variante, string> = {
  primario: "bg-tinta text-papel hover:bg-tomate",
  destaque: "bg-manteiga text-tinta hover:bg-papel",
  secundario: "border-2 border-tinta text-tinta hover:bg-tinta hover:text-papel",
  fantasma: "text-tinta underline-offset-4 hover:underline",
  perigo: "bg-erro text-papel hover:bg-tinta",
};

const TAMANHOS: Record<Tamanho, string> = {
  sm: "min-h-10 px-4 text-sm",
  md: "min-h-12 px-5",
  lg: "min-h-14 px-7 text-lg",
};

function classes({ variante = "primario", tamanho = "md", className = "" }: Aparencia) {
  return `inline-flex items-center justify-center gap-2 rounded-full text-center font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTES[variante]} ${TAMANHOS[tamanho]} ${className}`;
}

export function Botao({
  variante,
  tamanho,
  className,
  carregando = false,
  disabled,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> &
  Aparencia & { carregando?: boolean; children: ReactNode }) {
  return (
    <button
      className={classes({ variante, tamanho, className })}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      {...props}
    >
      {carregando && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}

/** Link com cara de botão. Um <button> dentro de <a> é HTML inválido e confunde o leitor de tela. */
export function BotaoLink({
  variante,
  tamanho,
  className,
  ...props
}: ComponentProps<typeof Link> & Aparencia) {
  return <Link className={classes({ variante, tamanho, className })} {...props} />;
}
