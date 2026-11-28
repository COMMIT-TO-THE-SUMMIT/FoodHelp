"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { useDemo } from "@/context/DemoContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import ClaimedCard from "@/components/ClaimedCard";
import Spinner from "@/components/Spinner";
import type { FoodPost } from "@/types";

export default function NgoDashboardPage() {
  const { users, activeUser, switchUser, refreshNotifications } = useDemo();
  const [foods, setFoods] = useState<FoodPost[]>([]);
  const [loading, setLoading] = useState(true);

  const ngoUsers = useMemo(
    () => users.filter((u) => u.role === "ngo"),
    [users]
  );

  const selectedNgo = useMemo(() => {
    if (activeUser?.role === "ngo") return activeUser;
    return ngoUsers[0] ?? null;
  }, [activeUser, ngoUsers]);

  const fetchFoods = useCallback(async () => {
    if (!selectedNgo?.id) return;
    try {
      setLoading(true);
      const res = await fetch(
        `/api/food/claimed?ngoId=${encodeURIComponent(selectedNgo.id)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      setFoods(data.data || []);
    } catch {
      setFoods([]);
    } finally {
      setLoading(false);
    }
  }, [selectedNgo?.id]);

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
    if (!supabase || !selectedNgo?.id) return;

    const channel = supabase
      .channel(`ngo-foods-${selectedNgo.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "food_posts",
        },
        () => {
          fetchFoods();
          refreshNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedNgo?.id, fetchFoods, refreshNotifications]);

  if (loading && foods.length === 0) return <Spinner />;

  return (
    <div className="min-h-screen bg-gray-50 pt-24 px-6 pb-12 md:px-16">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 bg-white border border-lime-200 rounded-xl p-4 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              NGO View (Demo Mode)
            </p>
            <h1 className="text-2xl font-bold text-gray-900">
              {selectedNgo?.name || "NGO Dashboard"}
            </h1>
            <p className="text-xs text-gray-500">
              Claimed & Collected Food Posts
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
              <MapPin size={16} /> Discover Nearby Food
            </Link>
          </div>
        </div>

        {foods.length === 0 ? (
          <div className="h-[55vh] flex flex-col items-center justify-center text-center gap-3">
            <p className="text-2xl md:text-3xl text-gray-700 font-semibold">
              No food posts claimed yet by {selectedNgo?.name}.
            </p>
            <Link
              href="/mapview"
              className="px-6 py-2.5 rounded-full bg-[#9fc235] text-white font-medium"
            >
              Open Live Food Map
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {foods.map((food) => (
              <ClaimedCard
                key={food.id}
                food={food}
                ngoId={selectedNgo?.id}
                refresh={fetchFoods}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
