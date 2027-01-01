// Banco usado quando a suíte do app roda sobre o PGlite (npm run demo:test).
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PrismaClient } from "@prisma/client";
import { PrismaPGlite } from "pglite-prisma-adapter";

const pg = new PGlite();
for (const pasta of readdirSync("prisma/migrations").filter((n) => !n.includes(".")).sort()) {
  await pg.exec(readFileSync(`prisma/migrations/${pasta}/migration.sql`, "utf8"));
}
await pg.refreshArrayTypes();

export const prisma = new PrismaClient({ adapter: new PrismaPGlite(pg) });
