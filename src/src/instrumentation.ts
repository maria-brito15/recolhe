// instrumentation.ts

export async function register() {}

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
