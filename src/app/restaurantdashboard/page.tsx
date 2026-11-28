"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { useDemo } from "@/context/DemoContext";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import CreateFood from "@/components/CreateFood";
import EditFood from "@/components/EditFood";
import FoodCard from "@/components/FoodCard";
import Spinner from "@/components/Spinner";
import type { FoodPost } from "@/types";

export default function RestaurantDashboardPage() {
  const { users, activeUser, switchUser, refreshNotifications } = useDemo();
  const [foods, setFoods] = useState<FoodPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editFood, setEditFood] = useState<FoodPost | null>(null);
  const hasLoadedRef = useRef(false);

  const restaurantUsers = useMemo(
    () => users.filter((u) => u.role === "restaurant"),
    [users]
  );

  const selectedRestaurant = useMemo(() => {
    if (activeUser?.role === "restaurant") return activeUser;
    return restaurantUsers[0] ?? null;
  }, [activeUser, restaurantUsers]);

  const fetchFoods = useCallback(async () => {
    if (!selectedRestaurant?.id) return;
    try {
      if (!hasLoadedRef.current) setLoading(true);
      const res = await fetch(
        `/api/food/restaurant/${selectedRestaurant.id}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load restaurant foods");
      }
      setFoods(data.data || []);
      setError(null);
      hasLoadedRef.current = true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load restaurant foods";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedRestaurant?.id]);

  useEffect(() => {
    hasLoadedRef.current = false;
    fetchFoods();
  }, [fetchFoods]);

  // Listen for demo resets
  useEffect(() => {
    const onReset = () => fetchFoods();
    window.addEventListener("foodhelp_demo_reset", onReset);
    return () => window.removeEventListener("foodhelp_demo_reset", onReset);
  }, [fetchFoods]);

  // Supabase Realtime updates for this restaurant's posts & claims
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !selectedRestaurant?.id) return;

    const channel = supabase
      .channel(`restaurant-foods-${selectedRestaurant.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "food_posts",
          filter: `restaurant_id=eq.${selectedRestaurant.id}`,
        },
        (payload) => {
          if (payload.eventType === "UPDATE") {
            const updated = payload.new as FoodPost;
            if (updated.status === "claimed") {
              toast.success(`"${updated.food_name}" is now fully claimed!`);
            } else if (updated.status === "collected") {
              toast.success(`"${updated.food_name}" has been collected!`);
            }
          }
          fetchFoods();
          refreshNotifications();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "food_claims",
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
  }, [selectedRestaurant?.id, fetchFoods, refreshNotifications]);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/food/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Delete failed");
      }
      toast.success("Food post deleted successfully");
      setFoods((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  if (loading && foods.length === 0 && !error) return <Spinner />;

  return (
    <div className="min-h-screen bg-gray-50 pt-24 px-6 pb-12 md:px-16">
      <div className="max-w-7xl mx-auto">
        {/* Demo Role Banner */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 bg-white border border-lime-200 rounded-xl p-4 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
              Restaurant View (Demo Mode)
            </p>
            <h1 className="text-2xl font-bold text-gray-900">
              {selectedRestaurant?.name || "Restaurant Dashboard"}
            </h1>
            <p className="text-xs text-gray-500">
              {selectedRestaurant?.address}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {restaurantUsers.length > 1 && (
              <select
                value={selectedRestaurant?.id || ""}
                onChange={(e) => switchUser(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                {restaurantUsers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="px-5 py-2.5 flex items-center gap-1.5 text-sm font-semibold rounded-full bg-[#d5f083] hover:bg-[#c3e65a] text-gray-900 cursor-pointer transition shadow-sm"
            >
              <Plus size={18} /> Create Food Post
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-center justify-between gap-4 bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-sm">
            <span>{error}</span>
            <button
              type="button"
              onClick={fetchFoods}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        )}

        {foods.length === 0 && !error ? (
          <div className="h-[55vh] flex flex-col items-center justify-center text-center gap-3">
            <p className="text-2xl md:text-3xl text-gray-700 font-semibold">
              No food posts created yet.
            </p>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="px-6 py-2.5 rounded-full bg-[#9fc235] text-white font-medium cursor-pointer"
            >
              Create Your First Post
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {foods.map((food) => (
              <FoodCard
                key={food.id}
                food={food}
                onDelete={handleDelete}
                onEdit={(item) => setEditFood(item)}
              />
            ))}
          </div>
        )}
      </div>

      <CreateFood
        open={showCreate}
        restaurantId={selectedRestaurant?.id}
        onClose={() => setShowCreate(false)}
        onCreated={fetchFoods}
      />

      <EditFood
        open={!!editFood}
        food={editFood}
        onClose={() => setEditFood(null)}
        onUpdated={fetchFoods}
      />
    </div>
  );
}
