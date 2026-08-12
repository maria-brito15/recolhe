// app/docs/page.tsx
"use client";

import { useEffect } from "react";
import Link from "next/link";
import Script from "next/script";

export default function PaginaDocumentacaoApi() {
  useEffect(() => {
    const inicializar = () => {
      const swaggerUIBundle = (
        window as unknown as {
          SwaggerUIBundle?: (config: Record<string, unknown>) => void;
        }
      ).SwaggerUIBundle;
      if (!swaggerUIBundle) return;

      swaggerUIBundle({
        url: "/api/docs",
        dom_id: "#swagger-ui",
        presets: [
          (
            swaggerUIBundle as unknown as {
              presets: { apis: unknown };
            }
          ).presets.apis,
        ],
        layout: "BaseLayout",
        deepLinking: true,
      });
    };

    if (
      (window as unknown as { SwaggerUIBundle?: unknown }).SwaggerUIBundle
    ) {
      inicializar();
    } else {
      window.addEventListener("swagger-ui-carregado", inicializar);
      return () =>
        window.removeEventListener("swagger-ui-carregado", inicializar);
    }
  }, []);

  return (
    <>
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14/swagger-ui.min.css"
      />
      <Script
        src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14/swagger-ui-bundle.min.js"
        strategy="afterInteractive"
        onLoad={() => {
          window.dispatchEvent(new Event("swagger-ui-carregado"));
        }}
      />
      <div className="bg-creme">
        <div className="mx-auto max-w-6xl px-6 pt-10 pb-4">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-grafite-suave hover:text-lima-alta mb-4">
            ← Voltar ao ReColhe
          </Link>
          <span className="text-xs uppercase tracking-widest text-lima-alta">Referência técnica</span>
          <h1 className="mt-2 font-display text-3xl tracking-tight text-grafite">API do ReColhe</h1>
          <p className="mt-2 text-grafite-suave">
            Documentação interativa de todos os endpoints — teste requisições diretamente aqui.
          </p>
        </div>
      </div>
      <div id="swagger-ui" className="bg-grafite" />
    </>
  );
}
