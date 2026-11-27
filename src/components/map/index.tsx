"use client";

import dynamic from "next/dynamic";
import type { Pin } from "./leaflet-map";

export type { Pin };

export const MapView = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-[#E8EEEA]" aria-label="Loading map" />,
});
