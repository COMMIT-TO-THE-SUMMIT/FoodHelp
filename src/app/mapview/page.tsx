"use client";

import dynamic from "next/dynamic";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useDemo } from "@/context/DemoContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import MapFoodModal from "@/components/MapFoodModal";
import Spinner from "@/components/Spinner";
import type { FoodPost } from "@/types";

const LeafletMap = dynamic(() => import("@/components/LeafletMap"), {
  ssr: false,
  loading: () => <Spinner />,
});

export default function MapViewPage() {
  const { users, activeUser } = useDemo();
  const [radius, setRadius] = useState(5);
  const [radiusInput, setRadiusInput] = useState("5");
  const [foods, setFoods] = useState<FoodPost[]>([]);
  const [selectedFood, setSelectedFood] = useState<FoodPost | null>(null);
  const [noResults, setNoResults] = useState(false);
  const [loading, setLoading] = useState(false);

  const ngoUser = useMemo(() => {
    if (activeUser?.role === "ngo") return activeUser;
    return users.find((u) => u.role === "ngo") ?? null;
  }, [activeUser, users]);

  const ngoCenter = useMemo(
    () => ({
      lat: ngoUser?.latitude ?? 22.588,
      lng: ngoUser?.longitude ?? 88.409,
    }),
    [ngoUser?.latitude, ngoUser?.longitude]
  );

  const fetchFoods = useCallback(async () => {
    if (!ngoUser?.id) return;
    try {
      setLoading(true);
      const res = await fetch(
        `/api/food/nearby?radius_km=${radius}&ngoId=${encodeURIComponent(
          ngoUser.id
        )}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (data.success) {
        setFoods(data.foods || []);
        setNoResults((data.foods || []).length === 0);
      }
    } catch (err) {
      console.error("Failed to fetch nearby foods:", err);
    } finally {
      setLoading(false);
    }
  }, [ngoUser?.id, radius]);

  useEffect(() => {
    fetchFoods();
  }, [fetchFoods]);

  useEffect(() => {
    const onReset = () => fetchFoods();
    window.addEventListener("foodhelp_demo_reset", onReset);
    return () => window.removeEventListener("foodhelp_demo_reset", onReset);
  }, [fetchFoods]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("mapview-food-posts")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "food_posts" },
        () => {
          fetchFoods();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchFoods]);

  return (
    <div className="relative w-full h-screen pt-16 bg-gray-100">
      <div className="absolute z-20 top-20 right-4 sm:right-6 bg-white p-3.5 rounded-xl shadow-lg border border-gray-200 flex flex-wrap items-center gap-3">
        <label
          htmlFor="radius-input"
          className="text-sm font-medium text-gray-700"
        >
          Search Radius (km)
        </label>
        <input
          id="radius-input"
          type="number"
          min={1}
          max={100}
          value={radiusInput}
          onChange={(e) => {
            const val = e.target.value;
            setRadiusInput(val);
            const parsed = Number(val);
            if (val !== "" && !Number.isNaN(parsed)) {
              setRadius(Math.min(100, Math.max(1, parsed)));
            }
          }}
          onBlur={() => {
            const parsed = Number(radiusInput);
            const clamped =
              radiusInput === "" || Number.isNaN(parsed)
                ? 5
                : Math.min(100, Math.max(1, parsed));
            setRadius(clamped);
            setRadiusInput(String(clamped));
          }}
          className="border border-gray-300 px-2.5 py-1 rounded-lg w-20 text-sm"
        />
        <button
          type="button"
          onClick={fetchFoods}
          disabled={loading}
          className="inline-flex items-center gap-1.5 bg-[#9fc235] hover:bg-[#8bb01c] text-white px-3.5 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition"
        >
          <Search className="w-4 h-4" />
          {loading ? "Searching..." : "Search"}
        </button>
      </div>

      <div className="w-full h-full">
        <LeafletMap
          center={ngoCenter}
          radiusKm={radius}
          ngoName={ngoUser?.name || "NGO Location"}
          foods={foods}
          selectedFood={selectedFood}
          onSelectFood={setSelectedFood}
        />
      </div>

      {noResults && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 bg-white px-6 py-2.5 rounded-full shadow-lg border border-gray-200 text-sm">
          No available food posts within{" "}
          <span className="text-red-500 font-bold">{radius} km</span>
        </div>
      )}

      {selectedFood && (
        <MapFoodModal
          food={selectedFood}
          ngoId={ngoUser?.id}
          onClose={() => setSelectedFood(null)}
          refresh={fetchFoods}
        />
      )}
    </div>
  );
}
