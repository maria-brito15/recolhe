import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

interface Rotulado {
  id: string;
  rotulo: string;
  erro?: string;
  dica?: string;
}

/** Liga a dica e o erro ao campo, para o leitor de tela anunciar os dois. */
function acessibilidade({ id, erro, dica }: Rotulado) {
  return {
    "aria-invalid": erro ? true : undefined,
    "aria-describedby": erro ? `${id}-erro` : dica ? `${id}-dica` : undefined,
  } as const;
}

function CampoWrapper({
  id,
  rotulo,
  erro,
  dica,
  obrigatorio,
  children,
}: Rotulado & { obrigatorio?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {rotulo}
        {!obrigatorio && obrigatorio !== undefined && (
          <span className="font-normal text-tinta-suave"> (opcional)</span>
        )}
      </label>
      {children}
      {dica && !erro && (
        <p id={`${id}-dica`} className="text-sm text-tinta-suave">
          {dica}
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} className="text-sm font-medium text-erro">
          {erro}
        </p>
      )}
    </div>
  );
}

// 16px no texto: abaixo disso o iPhone amplia a tela ao focar o campo.
const estilo = (erro?: string) =>
  `w-full min-h-12 rounded-xl border-2 bg-papel px-3.5 text-base text-tinta placeholder:text-tinta-suave ${
    erro ? "border-erro" : "border-tinta/50 hover:border-tinta"
  }`;

export function Entrada({
  rotulo,
  erro,
  dica,
  id,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & Rotulado) {
  const campo = { id, rotulo, erro, dica };
  return (
    <CampoWrapper {...campo} obrigatorio={props.required}>
      <input id={id} className={`${estilo(erro)} ${className}`} {...acessibilidade(campo)} {...props} />
    </CampoWrapper>
  );
}

export function Selecao({
  rotulo,
  erro,
  dica,
  id,
  opcoes,
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> &
  Rotulado & { opcoes: { valor: string; texto: string }[] }) {
  const campo = { id, rotulo, erro, dica };
  return (
    <CampoWrapper {...campo} obrigatorio={props.required}>
      <select id={id} className={`${estilo(erro)} ${className}`} {...acessibilidade(campo)} {...props}>
        {opcoes.map((op) => (
          <option key={op.valor} value={op.valor}>
            {op.texto}
          </option>
        ))}
      </select>
    </CampoWrapper>
  );
}
