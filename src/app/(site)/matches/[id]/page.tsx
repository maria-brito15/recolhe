import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

/** Destino dos links de e-mail: leva o convite à página do excedente. */
export default async function AbrirConvite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) redirect(`/login?callbackUrl=${encodeURIComponent(`/matches/${id}`)}`);

  const match = await prisma.match.findUnique({ where: { id }, select: { excedenteId: true } });
  if (!match) notFound();
  redirect(`/excedentes/${match.excedenteId}`);
}
