// instrumentation.ts
//
// Captura exceções não tratadas que escapam dos try/catch das rotas
// (erros em Server Components, erros que vazam do App Router antes de
// chegar num catch nosso, etc). Complementa lib/logger.ts, que cobre os
// catch explícitos dentro das rotas de API.
//
// Roda tanto em runtime Node quanto Edge — como o Prisma (via pg) só
// funciona em Node, o registro em banco é pulado no Edge (não há muito
// o que fazer ali além de logar no console de qualquer forma).

export async function register() {
  
  
}

export async function onRequestError(
  err: unknown,
  request: {
    path: string;
    method: string;
    headers: Record<string, string | string[] | undefined>;
  },
  context: {
    routerKind: "Pages Router" | "App Router";
    routePath: string;
    routeType: string;
  },
) {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    
    console.error("[instrumentation][onRequestError][edge]", err, {
      path: request.path,
      method: request.method,
      routePath: context.routePath,
    });
    return;
  }

  
  
  const { registrarErro } = await import("@/lib/logger");

  await registrarErro(
    `instrumentation][${context.routerKind}][${context.routePath}`,
    err,
    {
      rota: request.path,
      metodo: request.method,
      routeType: context.routeType,
    },
    "FATAL",
  );
}
