// lib/geo/openrouteservice.ts

const ORS_BASE_URL = "https://api.openrouteservice.org";

export class OrsIndisponivelError extends Error {
  constructor(causa?: unknown) {
    super("OpenRouteService indisponível ou sem cota.");
    this.name = "OrsIndisponivelError";
    this.cause = causa;
  }
}

export interface PontoGeo {
  latitude: number;
  longitude: number;
}

function chaveOrs(): string {
  const chave = process.env.OPENROUTESERVICE_API_KEY;
  if (!chave)
    throw new OrsIndisponivelError("OPENROUTESERVICE_API_KEY não configurada");
  return chave;
}

async function fetchOrs(path: string, body: unknown, timeoutMs = 6000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resposta = await fetch(`${ORS_BASE_URL}${path}`, {
      method: "POST",
      headers: {
        Authorization: chaveOrs(),
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify(body),
    });
    if (!resposta.ok) {
      const corpo = await resposta.text().catch(() => "");
      throw new Error(`ORS respondeu ${resposta.status}: ${corpo}`);
    }
    return resposta.json();
  } catch (erro) {
    throw new OrsIndisponivelError(erro);
  } finally {
    clearTimeout(timeout);
  }
}

export interface DistanciaReal {
  distanciaKm: number;
  duracaoMin: number;
}

export async function calcularMatrizDistancias(
  origem: PontoGeo,
  destinos: PontoGeo[],
): Promise<(DistanciaReal | null)[]> {
  if (destinos.length === 0) return [];

  const locations = [
    [origem.longitude, origem.latitude],
    ...destinos.map((d) => [d.longitude, d.latitude]),
  ];

  const dados = await fetchOrs("/v2/matrix/driving-car", {
    locations,
    sources: [0],
    destinations: destinos.map((_, i) => i + 1),
    metrics: ["distance", "duration"],
    units: "km",
  });

  const distancias: (number | null)[] = dados?.distances?.[0] ?? [];
  const duracoes: (number | null)[] = dados?.durations?.[0] ?? [];

  // O ORS devolve null quando não há caminho por rua; isso não é "0 km".
  return destinos.map((_, i) => {
    const distancia = distancias[i];
    if (distancia == null) return null;
    return {
      distanciaKm: Number(distancia.toFixed(2)),
      duracaoMin: Number(((duracoes[i] ?? 0) / 60).toFixed(1)),
    };
  });
}

export interface ParadaColeta {
  id: string;
  ponto: PontoGeo;
  quantidadeKg?: number;
}

export interface RotaOtimizada {
  ordem: ParadaColeta[];
  distanciaTotalKm: number;
  duracaoTotalMin: number;
}

export async function otimizarRotaColeta(
  partida: PontoGeo,
  paradas: ParadaColeta[],
  capacidadeKg?: number,
): Promise<RotaOtimizada> {
  if (paradas.length === 0) {
    return { ordem: [], distanciaTotalKm: 0, duracaoTotalMin: 0 };
  }

  const jobs = paradas.map((p, i) => ({
    id: i + 1,
    location: [p.ponto.longitude, p.ponto.latitude],
    ...(p.quantidadeKg && { amount: [Math.ceil(p.quantidadeKg)] }),
  }));

  const vehicles = [
    {
      id: 1,
      profile: "driving-car",
      start: [partida.longitude, partida.latitude],
      end: [partida.longitude, partida.latitude],
      ...(capacidadeKg && { capacity: [Math.ceil(capacidadeKg)] }),
    },
  ];

  const dados = await fetchOrs("/optimization", { jobs, vehicles }, 10000);

  const rota = dados?.routes?.[0];
  if (!rota) {
    throw new OrsIndisponivelError("VROOM não retornou uma rota válida");
  }

  const stepsDeJob = (rota.steps ?? []).filter(
    (s: { type: string }) => s.type === "job",
  );
  const ordem: ParadaColeta[] = stepsDeJob.map(
    (step: { job: number }) => paradas[step.job - 1],
  );

  return {
    ordem,
    distanciaTotalKm: Number(((rota.distance ?? 0) / 1000).toFixed(2)),
    duracaoTotalMin: Number(((rota.duration ?? 0) / 60).toFixed(1)),
  };
}
