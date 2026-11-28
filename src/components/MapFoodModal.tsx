"use client";

import { MapPin, X } from "lucide-react";
import React, { useState } from "react";
import toast from "react-hot-toast";
import { useDemo } from "@/context/DemoContext";
import FoodSafetyBadges from "./FoodSafetyBadges";
import { formatISTDateTime } from "@/lib/format";
import type { FoodPost } from "@/types";

interface MapFoodModalProps {
  food: FoodPost;
  ngoId?: string;
  onClose: () => void;
  refresh: () => void;
}

export default function MapFoodModal({
  food,
  ngoId,
  onClose,
  refresh,
}: MapFoodModalProps) {
  const { activeUser, refreshNotifications } = useDemo();
  const [claiming, setClaiming] = useState(false);

  const handleClaimPickup = async () => {
    if (food.status !== "available" || food.remaining_quantity <= 0) return;
    try {
      setClaiming(true);
      const res = await fetch(`/api/food/${food.id}/claim`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ngoId: ngoId || activeUser?.id,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to claim pickup");
      }
      toast.success(
        `Pickup claimed for "${food.food_name}"! Confirm collected quantity in NGO Dashboard.`
      );
      await refreshNotifications();
      refresh();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to claim pickup"
      );
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-xl shadow-xl overflow-hidden p-3 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between m-2">
          <h2 className="text-lg font-semibold text-gray-800">Food Details</h2>
          <X
            className="cursor-pointer text-gray-600 hover:text-gray-900"
            onClick={onClose}
          />
        </div>

        <div className="w-full h-44 overflow-hidden px-2">
          <img
            src={food.image_url || "/assets/food.jpg"}
            alt={food.food_name}
            className="w-full h-full object-cover rounded-lg"
          />
        </div>

        <div className="py-3 px-2 space-y-2.5 text-sm">
          <div>
            <h3 className="text-gray-900 text-xl font-semibold">
              {food.food_name}
            </h3>
            {food.restaurant_name && (
              <p className="text-xs font-medium text-blue-800 mt-0.5">
                Donor: {food.restaurant_name}
              </p>
            )}
          </div>

          <FoodSafetyBadges
            dietaryType={food.dietary_type || "Pure Veg"}
            storageType={food.storage_type || "Hot"}
            allergens={food.allergens || []}
          />

          <p className="text-gray-500 text-xs">
            {food.description || "No description available"}
          </p>

          <div className="space-y-1 pt-1 text-xs sm:text-sm">
            <p>
              <strong>Available:</strong>{" "}
              <span className="font-semibold text-green-700">
                {food.remaining_quantity}
              </span>{" "}
              of {food.total_quantity} meals
            </p>
            <p>
              <strong>Expiry:</strong> {formatISTDateTime(food.expiry_time)}
            </p>
            {typeof food.distance_km === "number" && (
              <p>
                <strong>Distance:</strong> {food.distance_km} km away
              </p>
            )}
            <p>
              <strong>Status:</strong>{" "}
              <span className="capitalize text-green-600 font-semibold">
                {food.status}
              </span>
            </p>
          </div>

          <p className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
            Claiming reserves your pickup slot without locking the whole batch.
            You will enter the exact meals taken when marking collected.
          </p>
        </div>

        <div className="p-2 flex gap-2">
          <a
            href={`https://www.openstreetmap.org/directions?to=${food.latitude}%2C${food.longitude}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50"
          >
            <MapPin className="w-4 h-4" /> Route
          </a>
          <button
            type="button"
            disabled={
              food.status !== "available" ||
              food.remaining_quantity <= 0 ||
              claiming
            }
            onClick={handleClaimPickup}
            className="flex-1 bg-[#7da30be6] hover:bg-[#6d8f08] disabled:bg-gray-300 text-white py-2.5 rounded-lg font-medium transition cursor-pointer disabled:cursor-not-allowed"
          >
            {claiming ? "Claiming Pickup..." : "Claim Pickup"}
          </button>
        </div>
      </div>
    </div>
  );
}
