/** O pedaço de "next/server" que as rotas usam, sobre o Request e o Response do próprio navegador. */
export class NextRequest extends Request {
  get nextUrl(): URL {
    return new URL(this.url);
  }
}

export class NextResponse extends Response {
  static json(corpo: unknown, init?: ResponseInit): NextResponse {
    const headers = new Headers(init?.headers);
    headers.set("Content-Type", "application/json");
    return new NextResponse(JSON.stringify(corpo), { ...init, headers });
  }

  static next(): NextResponse {
    return new NextResponse(null, { headers: { "x-middleware-next": "1" } });
  }
}

export function after(tarefa: () => Promise<unknown>): void {
  void tarefa();
}
