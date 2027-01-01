"use client";

import dynamic from "next/dynamic";

// O Leaflet usa `window` ao carregar, então só existe no navegador.
const MapaInterno = dynamic(() => import("./MapaInterno"), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-papel-3" />,
});

export function Mapa({
  className = "",
  ...props
}: React.ComponentProps<typeof MapaInterno> & { className?: string }) {
  return (
    <div className={`mapa overflow-hidden rounded-2xl border-2 border-tinta ${className}`}>
      <MapaInterno {...props} />
    </div>
  );
}
