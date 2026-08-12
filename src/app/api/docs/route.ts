// app/api/docs/route.ts
import { NextResponse } from "next/server";
import { medirRota } from "@/lib/http/medir-rota";
import openapiSpec from "@/lib/openapi/spec.json";

export const GET = medirRota("/api/docs", "GET", async () => {
  return NextResponse.json(openapiSpec);
});
