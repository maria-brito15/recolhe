import { HTMLAttributes, ReactNode } from "react";

export function Cartao({
  children,
  className = "",
  etiqueta = false,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode; etiqueta?: boolean }) {
  return (
    <div
      className={`relative bg-creme-alto border border-linha rounded-2xl ${
        etiqueta ? "etiqueta" : ""
      } ${className}`}
      {...props}
    >
      {etiqueta && <span className="etiqueta-furo" aria-hidden="true" />}
      {children}
    </div>
  );
}
