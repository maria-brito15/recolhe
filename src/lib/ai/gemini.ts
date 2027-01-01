// lib/ai/gemini.ts

const GEMINI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

export class GeminiIndisponivelError extends Error {
  constructor(causa?: unknown) {
    super("Serviço de IA (Gemini) indisponível ou sem cota.");
    this.name = "GeminiIndisponivelError";
    this.cause = causa;
  }
}

interface GerarJSONOpcoes {
  systemInstruction?: string;
  temperature?: number;
  timeoutMs?: number;
}

export async function gerarJSON<T>(
  prompt: string,
  opcoes: GerarJSONOpcoes = {},
): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiIndisponivelError("GEMINI_API_KEY não configurada");
  }

  const modelo = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const { systemInstruction, temperature = 0.3, timeoutMs = 8000 } = opcoes;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resposta = await fetch(
      `${GEMINI_BASE_URL}/${modelo}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          ...(systemInstruction && {
            systemInstruction: { parts: [{ text: systemInstruction }] },
          }),
          generationConfig: {
            temperature,
            responseMimeType: "application/json",
          },
        }),
      },
    );

    if (!resposta.ok) {
      const corpo = await resposta.text().catch(() => "");
      throw new Error(`Gemini respondeu ${resposta.status}: ${corpo}`);
    }

    const dados = await resposta.json();
    const texto: string | undefined =
      dados?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!texto) {
      throw new Error("Gemini não retornou conteúdo utilizável");
    }

    return JSON.parse(texto) as T;
  } catch (erro) {
    throw new GeminiIndisponivelError(erro);
  } finally {
    clearTimeout(timeout);
  }
}
