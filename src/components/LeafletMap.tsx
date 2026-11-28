"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import React, { useEffect, useMemo } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import type { FoodPost } from "@/types";

interface LeafletMapProps {
  center: { lat: number; lng: number };
  radiusKm: number;
  ngoName: string;
  foods: FoodPost[];
  selectedFood: FoodPost | null;
  onSelectFood: (food: FoodPost) => void;
}

const DEFAULT_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function getZoomFromRadius(km: number): number {
  if (km <= 2) return 15;
  if (km <= 5) return 13;
  if (km <= 10) return 12;
  if (km <= 20) return 11;
  return 10;
}

function MapViewportController({
  center,
  radiusKm,
  selectedFood,
}: {
  center: { lat: number; lng: number };
  radiusKm: number;
  selectedFood: FoodPost | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedFood) {
      map.flyTo(
        [selectedFood.latitude, selectedFood.longitude],
        Math.max(14, getZoomFromRadius(radiusKm)),
        { duration: 0.7 }
      );
    }
  }, [map, selectedFood, radiusKm]);

  useEffect(() => {
    if (!selectedFood) {
      map.flyTo([center.lat, center.lng], getZoomFromRadius(radiusKm), {
        duration: 0.7,
      });
    }
  }, [map, center.lat, center.lng, radiusKm, selectedFood]);

  return null;
}

export default function LeafletMap({
  center,
  radiusKm,
  ngoName,
  foods,
  selectedFood,
  onSelectFood,
}: LeafletMapProps) {
  const tileUrl = process.env.NEXT_PUBLIC_OSM_TILE_URL || DEFAULT_TILE_URL;

  const ngoIcon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: '<div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      }),
    []
  );

  const foodIcon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: '<div class="pulse-marker"></div>',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      }),
    []
  );

  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={getZoomFromRadius(radiusKm)}
      className="w-full h-full z-0"
      scrollWheelZoom
    >
      <TileLayer url={tileUrl} attribution={OSM_ATTRIBUTION} maxZoom={19} />

      <MapViewportController
        center={center}
        radiusKm={radiusKm}
        selectedFood={selectedFood}
      />

      <Circle
        center={[center.lat, center.lng]}
        radius={radiusKm * 1000}
        pathOptions={{
          color: "#3b82f6",
          weight: 1.5,
          opacity: 0.65,
          fillColor: "#60a5fa",
          fillOpacity: 0.16,
        }}
      />

      <Marker position={[center.lat, center.lng]} icon={ngoIcon}>
        <Tooltip direction="top" offset={[0, -8]}>
          NGO: {ngoName}
        </Tooltip>
      </Marker>

      {foods.map((food) => (
        <Marker
          key={food.id}
          position={[food.latitude, food.longitude]}
          icon={foodIcon}
          eventHandlers={{
            click: () => onSelectFood(food),
          }}
        >
          <Tooltip direction="top" offset={[0, -8]}>
            {food.food_name} ({food.remaining_quantity}/{food.total_quantity}{" "}
            meals left · {food.dietary_type})
          </Tooltip>
        </Marker>
      ))}
    </MapContainer>
  );
}
