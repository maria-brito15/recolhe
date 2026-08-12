// app/api/relatorios/ods/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { relatorioOdsSchema } from "@/lib/schemas/relatorio-ods";
import {
  gerarRelatorioOds,
  gerarCsvRelatorioOds,
  gerarPdfRelatorioOds,
} from "@/services/ods-report.service";
import { ERROS } from "@/lib/http/responses";
import { medirRota } from "@/lib/http/medir-rota";
import { registrarErro } from "@/lib/logger";

function nomeArquivo(extensao: string): string {
  const data = new Date().toISOString().slice(0, 10);
  return `relatorio-ods-${data}.${extensao}`;
}

export const GET = medirRota("/api/relatorios/ods", "GET", async (request: NextRequest) => {
  const filtros = relatorioOdsSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!filtros.success) {
    return ERROS.dadosInvalidos(filtros.error.flatten());
  }

  const session = await auth();
  const usuario = session?.user;
  if (!usuario) {
    return ERROS.naoAutorizado();
  }

  const ehAdmin = usuario.role === "ADMIN";

  const escopo = ehAdmin
    ? {
        instituicaoId: filtros.data.instituicaoId,
        estabelecimentoId: filtros.data.estabelecimentoId,
      }
    : {
        instituicaoId: usuario.instituicaoId ?? undefined,
        estabelecimentoId: usuario.estabelecimentoId ?? undefined,
      };

  if (!ehAdmin && !escopo.instituicaoId && !escopo.estabelecimentoId) {
    return ERROS.acessoNegado();
  }

  try {
    const relatorio = await gerarRelatorioOds(
      { dataDe: filtros.data.dataDe, dataAte: filtros.data.dataAte },
      escopo,
    );

    if (filtros.data.formato === "csv") {
      const csv = gerarCsvRelatorioOds(relatorio);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${nomeArquivo("csv")}"`,
        },
      });
    }

    if (filtros.data.formato === "pdf") {
      const pdf = gerarPdfRelatorioOds(relatorio);
      return new NextResponse(new Uint8Array(pdf), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${nomeArquivo("pdf")}"`,
        },
      });
    }

    return NextResponse.json({ relatorio });
  } catch (erro) {
    await registrarErro("api/relatorios/ods][GET", erro, { usuarioId: usuario.id });
    return ERROS.interno("gerar relatório ODS");
  }
});
