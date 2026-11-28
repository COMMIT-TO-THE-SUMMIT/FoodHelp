"use client";

import dynamic from "next/dynamic";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Filter, Search, X } from "lucide-react";
import { useDemo } from "@/context/DemoContext";
import { ALLERGEN_TYPES, DIETARY_TYPES, STORAGE_TYPES } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import MapFoodModal from "@/components/MapFoodModal";
import Spinner from "@/components/Spinner";
import type {
  AllergenType,
  DietaryType,
  FoodPost,
  StorageType,
} from "@/types";

const LeafletMap = dynamic(() => import("@/components/LeafletMap"), {
  ssr: false,
  loading: () => <Spinner />,
});

export default function MapViewPage() {
  const { users, activeUser } = useDemo();
  const [radius, setRadius] = useState(5);
  const [radiusInput, setRadiusInput] = useState("5");
  const [dietaryFilter, setDietaryFilter] = useState<DietaryType | "">("");
  const [storageFilter, setStorageFilter] = useState<StorageType | "">("");
  const [excludedAllergens, setExcludedAllergens] = useState<AllergenType[]>(
    []
  );
  const [showFilters, setShowFilters] = useState(true);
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
      const params = new URLSearchParams({
        radius_km: String(radius),
        ngoId: ngoUser.id,
      });
      if (dietaryFilter) params.set("dietary_type", dietaryFilter);
      if (storageFilter) params.set("storage_type", storageFilter);
      if (excludedAllergens.length > 0) {
        params.set("exclude_allergens", excludedAllergens.join(","));
      }

      const res = await fetch(`/api/food/nearby?${params.toString()}`, {
        cache: "no-store",
      });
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
  }, [
    ngoUser?.id,
    radius,
    dietaryFilter,
    storageFilter,
    excludedAllergens,
  ]);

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
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "food_claims" },
        () => {
          fetchFoods();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchFoods]);

  const toggleExcludedAllergen = (allergen: AllergenType) => {
    setExcludedAllergens((prev) =>
      prev.includes(allergen)
        ? prev.filter((a) => a !== allergen)
        : [...prev, allergen]
    );
  };

  const hasActiveFilters =
    Boolean(dietaryFilter) ||
    Boolean(storageFilter) ||
    excludedAllergens.length > 0;

  const clearFilters = () => {
    setDietaryFilter("");
    setStorageFilter("");
    setExcludedAllergens([]);
  };

  return (
    <div className="relative w-full h-screen pt-16 bg-gray-100">
      {/* Floating Search & Safety Filter Controls */}
      <div className="absolute z-20 top-20 right-4 sm:right-6 max-w-[calc(100vw-2rem)] sm:max-w-md flex flex-col items-end gap-2">
        <div className="bg-white p-3 rounded-xl shadow-lg border border-gray-200 flex flex-wrap items-center gap-2.5">
          <label
            htmlFor="radius-input"
            className="text-xs sm:text-sm font-medium text-gray-700"
          >
            Radius (km)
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
            className="border border-gray-300 px-2 py-1 rounded-lg w-16 text-sm"
          />
          <button
            type="button"
            onClick={fetchFoods}
            disabled={loading}
            className="inline-flex items-center gap-1.5 bg-[#9fc235] hover:bg-[#8bb01c] text-white px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium cursor-pointer transition"
          >
            <Search className="w-3.5 h-3.5" />
            {loading ? "Searching..." : "Search"}
          </button>
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition ${
              hasActiveFilters
                ? "bg-blue-950 text-white border-blue-950"
                : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            Filters{hasActiveFilters ? " •" : ""}
          </button>
        </div>

        {showFilters && (
          <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-xl shadow-lg border border-gray-200 w-full space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-800 uppercase tracking-wider text-[11px]">
                Dietary, Storage & Allergen Filters
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-0.5 text-red-600 hover:underline font-medium cursor-pointer"
                >
                  <X className="w-3 h-3" /> Clear
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="dietary-filter"
                  className="block text-[11px] font-medium text-gray-500 mb-1"
                >
                  Dietary Type
                </label>
                <select
                  id="dietary-filter"
                  value={dietaryFilter}
                  onChange={(e) =>
                    setDietaryFilter(e.target.value as DietaryType | "")
                  }
                  className="w-full border border-gray-300 rounded-lg px-2 py-1.5 bg-white text-xs"
                >
                  <option value="">All Dietary</option>
                  {DIETARY_TYPES.map((dt) => (
                    <option key={dt} value={dt}>
                      {dt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="storage-filter"
                  className="block text-[11px] font-medium text-gray-500 mb-1"
                >
                  Storage Type
                </label>
                <select
                  id="storage-filter"
                  value={storageFilter}
                  onChange={(e) =>
                    setStorageFilter(e.target.value as StorageType | "")
                  }
                  className="w-full border border-gray-300 rounded-lg px-2 py-1.5 bg-white text-xs"
                >
                  <option value="">All Storage</option>
                  {STORAGE_TYPES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-medium text-gray-500 mb-1">
                Exclude Allergens
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ALLERGEN_TYPES.map((allergen) => {
                  const excluded = excludedAllergens.includes(allergen);
                  return (
                    <button
                      key={allergen}
                      type="button"
                      onClick={() => toggleExcludedAllergen(allergen)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                        excluded
                          ? "bg-red-600 text-white border-red-600"
                          : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      {excluded ? `No ${allergen}` : allergen}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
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
          No matching food posts within{" "}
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
