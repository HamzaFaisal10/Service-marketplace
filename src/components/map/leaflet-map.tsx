"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Circle, Popup, useMap } from "react-leaflet";
import { useEffect } from "react";

export type Pin = { id: string; lat: number; lng: number; label: string; title: string; sub: string; href: string; featured?: boolean };

function Fit({ center, radiusKm }: { center: [number, number]; radiusKm: number }) {
  const map = useMap();
  useEffect(() => {
    const c = L.latLng(center[0], center[1]);
    map.fitBounds(c.toBounds(radiusKm * 2000), { padding: [20, 20] });
  }, [map, center, radiusKm]);
  return null;
}

export default function LeafletMap({
  center, radiusKm, pins, activeId, onHover, interactive = true,
}: { center: [number, number]; radiusKm: number; pins: Pin[]; activeId?: string | null; onHover?: (id: string | null) => void; interactive?: boolean }) {
  return (
    <MapContainer center={center} zoom={12} scrollWheelZoom={interactive} dragging={interactive} zoomControl={interactive} className="h-full w-full" attributionControl>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Fit center={center} radiusKm={radiusKm} />
      <Circle center={center} radius={radiusKm * 1000} pathOptions={{ color: "#0B6E4F", weight: 1.5, dashArray: "6 6", fillColor: "#0B6E4F", fillOpacity: 0.06 }} />
      <Marker
        position={center}
        icon={L.divIcon({ className: "", html: '<span style="display:block;width:16px;height:16px;border-radius:50%;background:#2563EB;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);transform:translate(-50%,-50%)"></span>', iconSize: [0, 0] })}
        interactive={false}
      />
      {pins.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lng]}
          zIndexOffset={activeId === p.id ? 1000 : p.featured ? 100 : 0}
          eventHandlers={{ mouseover: () => onHover?.(p.id), mouseout: () => onHover?.(null) }}
          icon={L.divIcon({
            className: "",
            html: `<span class="price-pin${activeId === p.id ? " active" : p.featured ? " featured" : ""}">${p.label}</span>`,
            iconSize: [0, 0],
          })}
        >
          <Popup>
            <a href={p.href} style={{ display: "flex", flexDirection: "column", gap: 2, color: "#10201A", textDecoration: "none", minWidth: 180 }}>
              <b style={{ fontSize: 15 }}>{p.title}</b>
              <span style={{ color: "#4A5B54" }}>{p.sub}</span>
              <span style={{ color: "#0B6E4F", fontWeight: 700 }}>View profile →</span>
            </a>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
