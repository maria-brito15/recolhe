import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

interface CampoWrapperProps {
  rotulo: string;
  erro?: string;
  dica?: string;
  obrigatorio?: boolean;
  children: ReactNode;
  htmlFor?: string;
}

function CampoWrapper({ rotulo, erro, dica, obrigatorio, children, htmlFor }: CampoWrapperProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-grafite-suave">
        {rotulo}
        {obrigatorio && <span className="text-ambar-alta ml-0.5">*</span>}
      </label>
      {children}
      {dica && !erro && <p className="text-xs text-grafite-suave/70">{dica}</p>}
      {erro && (
        <p className="text-xs text-vermelho flex items-center gap-1">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
            <path d="M12 8v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="12" cy="16" r="0.6" fill="currentColor" />
          </svg>
          {erro}
        </p>
      )}
    </div>
  );
}

const estiloBase =
  "w-full rounded-lg border bg-creme-alto px-3.5 py-2.5 text-[0.95rem] text-grafite placeholder:text-grafite-suave/40 transition-colors outline-none";

interface EntradaProps extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string;
  erro?: string;
  dica?: string;
}

export function Entrada({ rotulo, erro, dica, id, required, className = "", ...props }: EntradaProps) {
  return (
    <CampoWrapper rotulo={rotulo} erro={erro} dica={dica} obrigatorio={required} htmlFor={id}>
      <input
        id={id}
        required={required}
        className={`${estiloBase} ${
          erro
            ? "border-vermelho/60 focus:border-vermelho"
            : "border-linha focus:border-lima/60"
        } ${className}`}
        {...props}
      />
    </CampoWrapper>
  );
}

interface SelecaoProps extends SelectHTMLAttributes<HTMLSelectElement> {
  rotulo: string;
  erro?: string;
  dica?: string;
  opcoes: { valor: string; texto: string }[];
}

export function Selecao({ rotulo, erro, dica, id, required, opcoes, className = "", ...props }: SelecaoProps) {
  return (
    <CampoWrapper rotulo={rotulo} erro={erro} dica={dica} obrigatorio={required} htmlFor={id}>
      <select
        id={id}
        required={required}
        className={`${estiloBase} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%236b6a5c%22 stroke-width=%222%22><path d=%22M6 9l6 6 6-6%22/></svg>')] bg-no-repeat bg-[right_0.9rem_center] bg-[length:16px] pr-10 ${
          erro
            ? "border-vermelho/60 focus:border-vermelho"
            : "border-linha focus:border-lima/60"
        } ${className}`}
        {...props}
      >
        {opcoes.map((op) => (
          <option key={op.valor} value={op.valor} className="bg-creme-alto">
            {op.texto}
          </option>
        ))}
      </select>
    </CampoWrapper>
  );
}

interface AreaTextoProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  rotulo: string;
  erro?: string;
  dica?: string;
}

export function AreaTexto({ rotulo, erro, dica, id, required, className = "", ...props }: AreaTextoProps) {
  return (
    <CampoWrapper rotulo={rotulo} erro={erro} dica={dica} obrigatorio={required} htmlFor={id}>
      <textarea
        id={id}
        required={required}
        className={`${estiloBase} min-h-24 resize-y ${
          erro
            ? "border-vermelho/60 focus:border-vermelho"
            : "border-linha focus:border-lima/60"
        } ${className}`}
        {...props}
      />
    </CampoWrapper>
  );
}
