"use client";

import "leaflet/dist/leaflet.css";
import { divIcon, latLngBounds } from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";

export interface PontoMapa {
  latitude: number;
  longitude: number;
  titulo: string;
  /** Texto dentro do marcador. */
  marca: string;
  base?: boolean;
}

export interface MapaProps {
  pontos: PontoMapa[];
  /** Traça uma linha entre os pontos, na ordem, voltando ao primeiro. */
  circuito?: boolean;
  aoEscolher?: (latitude: number, longitude: number) => void;
}

const CENTRO_PADRAO: [number, number] = [-19.9227, -43.9451];
const TILES =
  process.env.NEXT_PUBLIC_OSM_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const escapar = (texto: string) => texto.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const icone = ({ marca, base }: PontoMapa) =>
  divIcon({
    className: "",
    html: `<span class="marcador ${base ? "marcador-base" : ""}">${escapar(marca)}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });

function Enquadrar({ pontos }: { pontos: PontoMapa[] }) {
  const mapa = useMap();
  const chave = JSON.stringify(pontos.map((p) => [p.latitude, p.longitude]));

  useEffect(() => {
    const coordenadas = JSON.parse(chave) as [number, number][];
    if (coordenadas.length === 1) mapa.setView(coordenadas[0], Math.max(mapa.getZoom(), 15));
    if (coordenadas.length > 1) mapa.fitBounds(latLngBounds(coordenadas), { padding: [40, 40] });
  }, [mapa, chave]);

  return null;
}

function Escolher({ aoEscolher }: { aoEscolher: NonNullable<MapaProps["aoEscolher"]> }) {
  useMapEvents({ click: (e) => aoEscolher(e.latlng.lat, e.latlng.lng) });
  return null;
}

export default function MapaInterno({ pontos, circuito, aoEscolher }: MapaProps) {
  const linha = pontos.map((p): [number, number] => [p.latitude, p.longitude]);

  return (
    <MapContainer center={linha[0] ?? CENTRO_PADRAO} zoom={12} scrollWheelZoom={false}>
      <TileLayer
        url={TILES}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <Enquadrar pontos={pontos} />
      {aoEscolher && <Escolher aoEscolher={aoEscolher} />}
      {circuito && linha.length > 1 && (
        <Polyline
          positions={[...linha, linha[0]]}
          pathOptions={{ color: "#d22b14", weight: 4, dashArray: "8 8" }}
        />
      )}
      {pontos.map((ponto, i) => (
        <Marker
          key={i}
          position={linha[i]}
          icon={icone(ponto)}
          title={ponto.titulo}
          alt={ponto.titulo}
          draggable={!!aoEscolher}
          eventHandlers={{
            dragend: (e) => {
              const { lat, lng } = e.target.getLatLng();
              aoEscolher?.(lat, lng);
            },
          }}
        >
          {!aoEscolher && <Popup>{ponto.titulo}</Popup>}
        </Marker>
      ))}
    </MapContainer>
  );
}
