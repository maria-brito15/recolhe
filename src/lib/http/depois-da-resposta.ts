// lib/http/depois-da-resposta.ts

import { after } from "next/server";

/**
 * Roda um efeito colateral (e-mail, webhook) sem atrasar a resposta. Em serverless, uma promise
 * solta pode morrer quando a resposta sai; `after` segura a função até ela terminar. Fora de uma
 * requisição (scripts, testes) `after` não existe e a tarefa roda na hora.
 */
export function depoisDaResposta(tarefa: () => Promise<unknown>): void {
  const executar = async () => {
    try {
      await tarefa();
    } catch (erro) {
      console.error("[depois-da-resposta] falha em efeito colateral:", erro);
    }
  };

  try {
    after(executar);
  } catch {
    void executar();
  }
}
