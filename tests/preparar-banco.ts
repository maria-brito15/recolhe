import { execFileSync } from "node:child_process";

const LOCAIS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Os testes apagam todas as tabelas: só aceita um banco local cujo nome termina em "_test". */
export default function preparar(): void {
  const texto = process.env.TEST_DATABASE_URL;
  if (!texto) {
    throw new Error(
      "Defina TEST_DATABASE_URL com um banco descartável, por exemplo " +
        "postgresql://postgres:postgres@localhost:55432/recolhe_test",
    );
  }

  const url = new URL(texto);
  if (!LOCAIS.has(url.hostname) || !url.pathname.endsWith("_test")) {
    throw new Error("TEST_DATABASE_URL precisa ser local e o nome do banco terminar em _test.");
  }

  process.env.DATABASE_URL = texto;
  // Testes não chamam serviços externos.
  for (const chave of ["GEMINI_API_KEY", "OPENROUTESERVICE_API_KEY", "RESEND_API_KEY"]) {
    process.env[chave] = "";
  }
  execFileSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit" });
}
