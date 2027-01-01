import { usePathname } from "next/navigation";
import { BotaoLink } from "./Botao";
import { EstadoVazio } from "./EstadoVazio";
import { Pagina } from "./Pagina";

export function PrecisaEntrar({ titulo, texto }: { titulo: string; texto: string }) {
  const caminho = usePathname();
  return (
    <Pagina titulo={titulo} estreita>
      <EstadoVazio
        titulo="Entre na sua conta"
        texto={texto}
        acao={
          <div className="mt-2 flex flex-wrap gap-3">
            <BotaoLink href={`/login?callbackUrl=${encodeURIComponent(caminho)}`}>Entrar</BotaoLink>
            <BotaoLink href="/registro" variante="secundario">
              Criar conta
            </BotaoLink>
          </div>
        }
      />
    </Pagina>
  );
}
