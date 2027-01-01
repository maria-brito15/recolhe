"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/layout/Logo";

const ITENS = [
  { href: "/admin", texto: "Visão geral", icone: "grade" },
  { href: "/admin/usuarios", texto: "Usuários", icone: "pessoas" },
  { href: "/admin/webhooks", texto: "Webhooks", icone: "link" },
  { href: "/admin/notificacoes", texto: "Notificações por email", icone: "correio" },
  { href: "/admin/monitoramento/erros", texto: "Erros do sistema", icone: "alerta" },
  { href: "/admin/monitoramento/desempenho", texto: "Desempenho de rotas", icone: "pulso" },
  { href: "/admin/logs", texto: "Trilha de auditoria", icone: "lista" },
  { href: "/docs", texto: "Documentação da API", icone: "livro" },
];

function Icone({ nome }: { nome: string }) {
  const props = {
    width: 17,
    height: 17,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (nome) {
    case "grade":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="8" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
          <rect x="13" y="13" width="8" height="8" rx="1.5" />
        </svg>
      );
    case "pessoas":
      return (
        <svg {...props}>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3.5 20c0-3.6 2.5-6 5.5-6s5.5 2.4 5.5 6" />
          <circle cx="17" cy="8" r="2.4" />
          <path d="M15 6c1.6-1.2 3.7-.6 4.3 1.3" />
        </svg>
      );
    case "link":
      return (
        <svg {...props}>
          <path d="M10 14a4.5 4.5 0 006.4 0l2-2a4.5 4.5 0 00-6.4-6.4l-1 1" />
          <path d="M14 10a4.5 4.5 0 00-6.4 0l-2 2a4.5 4.5 0 006.4 6.4l1-1" />
        </svg>
      );
    case "correio":
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
      );
    case "alerta":
      return (
        <svg {...props}>
          <path d="M12 3l9 16H3L12 3z" />
          <path d="M12 10v4" />
          <circle cx="12" cy="17.3" r="0.6" fill="currentColor" />
        </svg>
      );
    case "pulso":
      return (
        <svg {...props}>
          <path d="M3 12h4l2-7 4 14 2-7h6" />
        </svg>
      );
    case "lista":
      return (
        <svg {...props}>
          <path d="M8 6h13M8 12h13M8 18h13" />
          <circle cx="3.5" cy="6" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="3.5" cy="12" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="3.5" cy="18" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "livro":
      return (
        <svg {...props}>
          <path d="M4 5.5C4 4.7 4.7 4 5.5 4H11a2 2 0 012 2v14a1.5 1.5 0 00-1.5-1.5H5.5A1.5 1.5 0 014 17V5.5z" />
          <path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13a2 2 0 00-2 2v14a1.5 1.5 0 011.5-1.5h5.5a1.5 1.5 0 001.5-1.5V5.5z" />
        </svg>
      );
    default:
      return null;
  }
}

export function SidebarAdmin() {
  const pathname = usePathname();

  return (
    <aside className="border-b-2 border-tinta lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r-2 lg:border-b-0">
      <div className="flex items-center justify-between gap-4 px-4 py-4 lg:flex-col lg:items-start lg:px-5">
        <Link href="/" aria-label="ReColhe, página inicial">
          <Logo className="text-xl" />
        </Link>
        <Link href="/dashboard" className="py-2 text-sm font-semibold underline underline-offset-4">
          Voltar ao painel
        </Link>
      </div>

      <nav
        aria-label="Administração"
        className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-y-auto"
      >
        {ITENS.map((item) => {
          const ativo =
            item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={ativo ? "page" : undefined}
              className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-full px-4 text-sm font-medium whitespace-nowrap hover:bg-papel-3 aria-[current=page]:bg-manteiga"
            >
              <Icone nome={item.icone} />
              {item.texto}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
