import { auth } from "@/auth";
import { Cabecalho } from "@/components/layout/Cabecalho";
import { Rodape } from "@/components/layout/Rodape";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <>
      <Cabecalho usuario={session?.user} />
      <main id="conteudo" className="flex flex-1 flex-col">
        {children}
      </main>
      <Rodape comBarra={!!session?.user} />
    </>
  );
}
