"use client";

import { useState } from "react";
import { Aviso } from "@/components/ui/Aviso";
import { Botao } from "@/components/ui/Botao";
import { Entrada } from "@/components/ui/Campo";
import { Mapa } from "./Mapa";

export interface Local {
  latitude: string;
  longitude: string;
}

export const LOCAL_VAZIO: Local = { latitude: "", longitude: "" };

export function localPreenchido({ latitude, longitude }: Local): boolean {
  return latitude !== "" && longitude !== "";
}

export function SeletorLocal({ valor, aoMudar }: { valor: Local; aoMudar: (local: Local) => void }) {
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const escolher = (latitude: number, longitude: number) => {
    setErro(null);
    aoMudar({ latitude: latitude.toFixed(6), longitude: longitude.toFixed(6) });
  };

  function usarLocalizacao() {
    if (!navigator.geolocation) {
      setErro("Este navegador não informa a localização. Toque no mapa.");
      return;
    }
    setErro(null);
    setBuscando(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBuscando(false);
        escolher(coords.latitude, coords.longitude);
      },
      () => {
        setBuscando(false);
        setErro("Não conseguimos a sua localização. Toque no mapa para marcar o endereço.");
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  const preenchido = localPreenchido(valor);

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-1.5 text-sm font-semibold">Onde fica</legend>
      <div className="flex flex-wrap items-center gap-3">
        <Botao type="button" variante="secundario" tamanho="sm" carregando={buscando} onClick={usarLocalizacao}>
          Usar minha localização
        </Botao>
        <span className="text-sm text-tinta-suave">ou toque no mapa</span>
      </div>
      <Mapa
        className="h-64"
        aoEscolher={escolher}
        pontos={
          preenchido
            ? [
                {
                  latitude: Number(valor.latitude),
                  longitude: Number(valor.longitude),
                  titulo: "Local escolhido",
                  marca: "•",
                  base: true,
                },
              ]
            : []
        }
      />
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      <details>
        <summary className="cursor-pointer py-2 text-sm font-medium">
          {preenchido ? "Local marcado. Ajustar coordenadas" : "Digitar coordenadas"}
        </summary>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Entrada
            rotulo="Latitude"
            id="latitude"
            type="number"
            step="any"
            min={-90}
            max={90}
            value={valor.latitude}
            onChange={(e) => aoMudar({ ...valor, latitude: e.target.value })}
          />
          <Entrada
            rotulo="Longitude"
            id="longitude"
            type="number"
            step="any"
            min={-180}
            max={180}
            value={valor.longitude}
            onChange={(e) => aoMudar({ ...valor, longitude: e.target.value })}
          />
        </div>
      </details>
    </fieldset>
  );
}
