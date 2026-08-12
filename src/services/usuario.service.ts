// services/usuario.service.ts
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { RegistrarUsuarioInput } from "@/lib/schemas/usuario";
import { registrarLog } from "./log.service";

const SALT_ROUNDS = 12;

export class EmailJaCadastradoError extends Error {
  constructor() {
    super("Este email já está cadastrado");
    this.name = "EmailJaCadastradoError";
  }
}

export async function registrarUsuario(
  data: RegistrarUsuarioInput,
  ip?: string,
  userAgent?: string,
) {
  const existente = await prisma.usuario.findUnique({
    where: { email: data.email },
  });
  if (existente) throw new EmailJaCadastradoError();

  const senhaHash = await bcrypt.hash(data.senha, SALT_ROUNDS);

  let usuario: Awaited<ReturnType<typeof prisma.usuario.create>>;
  try {
    usuario = (await prisma.$transaction(async (tx) => {
      if (data.role === "ESTABELECIMENTO") {
        const estabelecimento = await tx.estabelecimento.create({
          data: data.estabelecimento,
        });
        return tx.usuario.create({
          data: {
            nome: data.nome,
            email: data.email,
            senhaHash,
            role: "ESTABELECIMENTO",
            estabelecimentoId: estabelecimento.id,
          },
        });
      }

      if (data.role === "INSTITUICAO") {
        const instituicao = await tx.instituicao.create({
          data: data.instituicao,
        });
        return tx.usuario.create({
          data: {
            nome: data.nome,
            email: data.email,
            senhaHash,
            role: "INSTITUICAO",
            instituicaoId: instituicao.id,
          },
        });
      }

      return tx.usuario.create({
        data: {
          nome: data.nome,
          email: data.email,
          senhaHash,
          role: "ADMIN",
        },
      });
    })) as Awaited<ReturnType<typeof prisma.usuario.create>>;
  } catch (erro) {
    // Corrida rara: dois cadastros com o mesmo email passaram pela checagem
    // findUnique acima antes de qualquer um confirmar o create. O banco
    // rejeita a segunda gravação (email é @unique); tratamos aqui como o
    // mesmo conflito de negócio já sinalizado para o caso comum, em vez de
    // deixar vazar como erro interno genérico.
    if (
      erro instanceof Prisma.PrismaClientKnownRequestError &&
      erro.code === "P2002" &&
      (erro.meta?.target as string[] | undefined)?.includes("email")
    ) {
      throw new EmailJaCadastradoError();
    }
    throw erro;
  }

  const { senhaHash: _senhaHash, ...usuarioSemSenha } = usuario;

  await registrarLog(
    usuario.id,
    "REGISTRAR_USUARIO",
    { email: usuario.email, role: data.role },
    ip,
    userAgent,
  );

  return usuarioSemSenha;
}
