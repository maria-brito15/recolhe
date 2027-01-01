export interface UsuarioNav {
  name?: string | null;
  role?: string;
}

export interface ItemNav {
  href: string;
  texto: string;
}

export function itensDe(role?: string): ItemNav[] {
  const comuns = [
    { href: "/dashboard", texto: "Painel" },
    { href: "/excedentes", texto: "Excedentes" },
  ];
  switch (role) {
    case "ESTABELECIMENTO":
      return [
        ...comuns,
        { href: "/previsao", texto: "Prever" },
        { href: "/cadastro/estabelecimento", texto: "Cadastro" },
      ];
    case "INSTITUICAO":
      return [
        ...comuns,
        { href: "/rota", texto: "Rota" },
        { href: "/cadastro/instituicao", texto: "Cadastro" },
      ];
    case "ADMIN":
      return [...comuns, { href: "/admin", texto: "Administração" }];
    default:
      return [];
  }
}
