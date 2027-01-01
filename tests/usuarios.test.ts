import bcrypt from "bcryptjs";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { registrarUsuarioSchema } from "@/lib/schemas/usuario";
import { EVENTOS_EMAIL } from "@/lib/schemas/webhook";
import { criarUsuario } from "@/services/admin.service";
import { obterPreferenciaNotificacao } from "@/services/notificacao-email.service";
import { buscarUsuarioPorEmail, registrarUsuario } from "@/services/usuario.service";
import { limparBanco } from "./fabricas";

beforeEach(limparBanco);
afterAll(() => prisma.$disconnect());

const cadastro = (email: string) =>
  registrarUsuarioSchema.parse({
    role: "INSTITUICAO",
    nome: "Ana",
    email,
    senha: "senha-segura",
    instituicao: { nome: "Cozinha", tipo: "ONG", latitude: -19.9, longitude: -43.9 },
  });

describe("cadastro", () => {
  it("grava o e-mail em minúsculas, a senha com hash e não devolve o hash", async () => {
    const usuario = await registrarUsuario(cadastro(" Ana@Teste.COM "));
    expect(usuario.email).toBe("ana@teste.com");
    expect(usuario).not.toHaveProperty("senhaHash");
    const salvo = await prisma.usuario.findUniqueOrThrow({ where: { id: usuario.id } });
    expect(await bcrypt.compare("senha-segura", salvo.senhaHash)).toBe(true);
  });

  it("recusa o mesmo e-mail com outra caixa e não deixa entidade órfã", async () => {
    await registrarUsuario(cadastro("ana@teste.com"));
    await expect(registrarUsuario(cadastro("ANA@teste.com"))).rejects.toThrow(/já está cadastrado/);
    expect(await prisma.instituicao.count()).toBe(1);
  });

  it("cadastros simultâneos com o mesmo e-mail criam uma conta só", async () => {
    const r = await Promise.allSettled([1, 2, 3].map(() => registrarUsuario(cadastro("a@b.com"))));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(await prisma.instituicao.count()).toBe(1);
  });
});

it("encontra conta antiga com maiúsculas e não confunde '_' com curinga", async () => {
  const base = { nome: "X", senhaHash: "h", role: "ADMIN" as const };
  await prisma.usuario.create({ data: { ...base, email: "aXb@teste.com" } });
  expect(await buscarUsuarioPorEmail("axb@teste.com")).not.toBeNull();
  expect(await buscarUsuarioPorEmail("a_b@teste.com")).toBeNull();
});

it("admin cria usuário com a entidade vinculada", async () => {
  const usuario = await criarUsuario({
    nome: "Zé",
    email: "ze@teste.com",
    senha: "senha-segura",
    role: "ESTABELECIMENTO",
    estabelecimento: { nome: "Feira", tipo: "FEIRA", latitude: -19.9, longitude: -43.9 },
  });
  expect(usuario.estabelecimentoId).toBeTruthy();
  expect(usuario).not.toHaveProperty("senhaHash");
});

it("sem preferência salva, a tela mostra todos os avisos ligados", async () => {
  expect((await obterPreferenciaNotificacao("x")).eventos).toEqual(EVENTOS_EMAIL);
});
