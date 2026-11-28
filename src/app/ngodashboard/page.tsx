"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { MapPin, RefreshCw } from "lucide-react";
import { useDemo } from "@/context/DemoContext";
import { formatISTDateTime } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import ClaimedCard from "@/components/ClaimedCard";
import FoodSafetyBadges from "@/components/FoodSafetyBadges";
import MapFoodModal from "@/components/MapFoodModal";
import Spinner from "@/components/Spinner";
import type { ClaimedFoodRecord, FoodPost } from "@/types";

export default function NgoDashboardPage() {
  const { users, activeUser, switchUser, refreshNotifications } = useDemo();
  const [claims, setClaims] = useState<ClaimedFoodRecord[]>([]);
  const [nearbyFoods, setNearbyFoods] = useState<FoodPost[]>([]);
  const [selectedFood, setSelectedFood] = useState<FoodPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  const ngoUsers = useMemo(
    () => users.filter((u) => u.role === "ngo"),
    [users]
  );

  const selectedNgo = useMemo(() => {
    if (activeUser?.role === "ngo") return activeUser;
    return ngoUsers[0] ?? null;
  }, [activeUser, ngoUsers]);

  const fetchDashboardData = useCallback(async () => {
    if (!selectedNgo?.id) return;
    try {
      if (!hasLoadedRef.current) setLoading(true);
      const [claimedRes, nearbyRes] = await Promise.all([
        fetch(
          `/api/food/claimed?ngoId=${encodeURIComponent(selectedNgo.id)}`,
          { cache: "no-store" }
        ),
        fetch(
          `/api/food/nearby?radius_km=50&ngoId=${encodeURIComponent(
            selectedNgo.id
          )}`,
          { cache: "no-store" }
        ),
      ]);

      const [claimedData, nearbyData] = await Promise.all([
        claimedRes.json(),
        nearbyRes.json(),
      ]);

      if (!claimedRes.ok || !claimedData.success) {
        throw new Error(claimedData.message || "Failed to load claimed foods");
      }

      setClaims(claimedData.data || []);
      if (nearbyRes.ok && nearbyData.success) {
        setNearbyFoods(nearbyData.foods || []);
      }
      setError(null);
      hasLoadedRef.current = true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load NGO dashboard"
      );
    } finally {
      setLoading(false);
    }
  }, [selectedNgo?.id]);

  useEffect(() => {
    hasLoadedRef.current = false;
    fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    const onReset = () => fetchDashboardData();
    window.addEventListener("foodhelp_demo_reset", onReset);
    return () => window.removeEventListener("foodhelp_demo_reset", onReset);
  }, [fetchDashboardData]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !selectedNgo?.id) return;

    const channel = supabase
      .channel(`ngo-claims-${selectedNgo.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "food_claims",
          filter: `ngo_id=eq.${selectedNgo.id}`,
        },
        () => {
          fetchDashboardData();
          refreshNotifications();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "food_posts",
        },
        () => {
          fetchDashboardData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedNgo?.id, fetchDashboardData, refreshNotifications]);

  if (loading && claims.length === 0 && nearbyFoods.length === 0 && !error) {
    return <Spinner />;
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-24 px-6 pb-12 md:px-16">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-lime-200 rounded-xl p-4 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              NGO View (Demo Mode)
            </p>
            <h1 className="text-2xl font-bold text-gray-900">
              {selectedNgo?.name || "NGO Dashboard"}
            </h1>
            <p className="text-xs text-gray-500">
              Claimed Pickups & Available Surplus Food Nearby
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {ngoUsers.length > 1 && (
              <select
                value={selectedNgo?.id || ""}
                onChange={(e) => switchUser(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                {ngoUsers.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            )}
            <Link
              href="/mapview"
              className="px-5 py-2.5 flex items-center gap-1.5 text-sm font-semibold rounded-full bg-[#9fc235] hover:bg-[#8bb01c] text-white transition shadow-sm"
            >
              <MapPin size={16} /> Open Live Map
            </Link>
          </div>
        </div>

        {error && (
          <div className="flex items-center justify-between gap-4 bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-sm">
            <span>{error}</span>
            <button
              type="button"
              onClick={fetchDashboardData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        )}

        {/* Section 1: Claimed & Collected Food Portions */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">
              My Claimed & Collected Pickups
            </h2>
            <span className="text-xs font-medium text-gray-500">
              {claims.length} item(s)
            </span>
          </div>

          {claims.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-gray-300 p-8 text-center space-y-2">
              <p className="text-base font-semibold text-gray-700">
                No food portions claimed yet by {selectedNgo?.name}.
              </p>
              <p className="text-xs text-gray-500">
                Claim a pickup from the Available Surplus Food section below or
                on the Live Food Map.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {claims.map((claim) => (
                <ClaimedCard
                  key={claim.id}
                  claim={claim}
                  ngoId={selectedNgo?.id}
                  refresh={fetchDashboardData}
                />
              ))}
            </div>
          )}
        </section>

        {/* Section 2: Available Surplus Food Nearby (Ready to Claim) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Available Surplus Food Nearby
              </h2>
              <p className="text-xs text-gray-500">
                Live donations within 50 km ready to claim
              </p>
            </div>
            <Link
              href="/mapview"
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Filter on Mapview →
            </Link>
          </div>

          {nearbyFoods.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">
              No available food donations found nearby right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {nearbyFoods.map((food) => (
                <div
                  key={food.id}
                  className="bg-white rounded-xl shadow-md border border-gray-100 flex flex-col overflow-hidden"
                >
                  <img
                    src={food.image_url || "/assets/food.jpg"}
                    alt={food.food_name}
                    className="w-full h-44 object-cover"
                  />
                  <div className="p-4 flex flex-col flex-1 justify-between space-y-3">
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {food.food_name}
                      </h3>
                      {food.restaurant_name && (
                        <p className="text-xs font-medium text-blue-800">
                          Donor: {food.restaurant_name}
                        </p>
                      )}
                      <FoodSafetyBadges
                        dietaryType={food.dietary_type || "Pure Veg"}
                        storageType={food.storage_type || "Hot"}
                        allergens={food.allergens || []}
                        compact
                      />
                      <div className="text-xs text-gray-700 space-y-1 pt-1">
                        <p>
                          <b>Available:</b>{" "}
                          <span className="font-semibold text-green-700">
                            {food.remaining_quantity}
                          </span>{" "}
                          of {food.total_quantity} meals
                        </p>
                        {typeof food.distance_km === "number" && (
                          <p>
                            <b>Distance:</b> {food.distance_km} km away
                          </p>
                        )}
                        <p>
                          <b>Expiry:</b> {formatISTDateTime(food.expiry_time)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedFood(food)}
                      className="w-full bg-[#9fc235] hover:bg-[#8bb01c] text-white py-2 rounded-lg text-sm font-semibold transition cursor-pointer"
                    >
                      Inspect & Claim Pickup
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedFood && (
        <MapFoodModal
          food={selectedFood}
          ngoId={selectedNgo?.id}
          onClose={() => setSelectedFood(null)}
          refresh={fetchDashboardData}
        />
      )}
    </div>
  );
}
