// lib/http/limite.ts

interface Registro {
  total: number;
  expiraEm: number;
}

const MAX_CHAVES = 10_000;

/**
 * Limite de tentativas em memória. Cada instância serverless tem o próprio contador: isto atrasa
 * força bruta e cadastro em massa, mas não substitui um limite na borda (firewall da hospedagem).
 */
export class LimiteDeTentativas {
  private registros = new Map<string, Registro>();

  constructor(
    private readonly maximo: number,
    private readonly janelaMs: number,
  ) {}

  excedido(chave: string, agora = Date.now()): boolean {
    const registro = this.registros.get(chave);
    return !!registro && registro.expiraEm > agora && registro.total >= this.maximo;
  }

  registrar(chave: string, agora = Date.now()): void {
    const atual = this.registros.get(chave);
    if (atual && atual.expiraEm > agora) {
      atual.total += 1;
      return;
    }
    if (this.registros.size >= MAX_CHAVES) {
      const maisAntiga = this.registros.keys().next().value;
      if (maisAntiga !== undefined) this.registros.delete(maisAntiga);
    }
    this.registros.delete(chave);
    this.registros.set(chave, { total: 1, expiraEm: agora + this.janelaMs });
  }

  limpar(chave: string): void {
    this.registros.delete(chave);
  }
}
