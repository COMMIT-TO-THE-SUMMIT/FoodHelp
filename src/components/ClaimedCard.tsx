"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { useDemo } from "@/context/DemoContext";
import { FOOD_STATUS_TEXT_CLASSES, formatISTDateTime } from "@/lib/format";
import type { FoodPost } from "@/types";

interface ClaimedCardProps {
  food: FoodPost;
  ngoId?: string;
  refresh: () => void;
}

export default function ClaimedCard({ food, ngoId, refresh }: ClaimedCardProps) {
  const { activeUser, refreshNotifications } = useDemo();
  const [submitting, setSubmitting] = useState(false);

  const status = food.status || "claimed";
  const color = FOOD_STATUS_TEXT_CLASSES[status] || "text-gray-500";

  const handleCollect = async () => {
    try {
      setSubmitting(true);
      const res = await fetch(`/api/food/${food.id}/collected`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ngoId: ngoId || activeUser?.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to mark collected");
      }
      toast.success(`"${food.food_name}" marked as collected`);
      await refreshNotifications();
      refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to collect food"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xl shadow-[#515739]/25 border border-gray-100 flex flex-col overflow-hidden w-full max-w-sm mx-auto">
      <div className="w-full h-48 sm:h-52 overflow-hidden">
        <img
          className="w-full h-full object-cover"
          src={food.image_url || "/assets/food.jpg"}
          alt={food.food_name || "Food image"}
        />
      </div>

      <div className="flex flex-col flex-1 justify-between p-4 space-y-3">
        <div className="space-y-2">
          <h3 className="text-gray-900 text-xl font-semibold">
            {food.food_name}
          </h3>
          {food.restaurant_name && (
            <p className="text-xs font-medium text-blue-800">
              From: {food.restaurant_name}
            </p>
          )}
          <p className="text-gray-500 text-sm line-clamp-2">
            {food.description || "No description"}
          </p>

          <div className="space-y-1 text-sm text-gray-700 pt-1">
            <p>
              <b>Quantity:</b> {food.quantity || "Not specified"}
            </p>
            <p>
              <b>Expiry:</b> {formatISTDateTime(food.expiry_time)}
            </p>
            <p>
              <b>Status:</b>{" "}
              <span className={`font-semibold capitalize ${color}`}>
                {status}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={status !== "claimed" || submitting}
          onClick={handleCollect}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white py-2.5 rounded-lg font-medium transition cursor-pointer disabled:cursor-not-allowed"
        >
          {submitting
            ? "Collecting..."
            : status === "collected"
              ? "Collected"
              : "Mark Collected"}
        </button>
      </div>
    </div>
  );
}
