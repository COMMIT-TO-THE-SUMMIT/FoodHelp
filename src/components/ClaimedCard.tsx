"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import { useDemo } from "@/context/DemoContext";
import FoodSafetyBadges from "./FoodSafetyBadges";
import { FOOD_STATUS_TEXT_CLASSES, formatISTDateTime } from "@/lib/format";
import type { ClaimedFoodRecord } from "@/types";

interface ClaimedCardProps {
  claim: ClaimedFoodRecord;
  ngoId?: string;
  refresh: () => void;
}

export default function ClaimedCard({ claim, ngoId, refresh }: ClaimedCardProps) {
  const { activeUser, refreshNotifications } = useDemo();
  const [showCollectModal, setShowCollectModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const food = claim.food_post;
  const maxCollectable = Math.max(0, food.remaining_quantity ?? 0);
  const [collectQty, setCollectQty] = useState<number>(
    Math.max(1, maxCollectable)
  );

  useEffect(() => {
    if (maxCollectable > 0) {
      setCollectQty((prev) => Math.min(maxCollectable, Math.max(1, prev)));
    }
  }, [maxCollectable]);

  const status = claim.status || "claimed";
  const color = FOOD_STATUS_TEXT_CLASSES[status] || "text-gray-500";

  const handleQtyChange = (next: number) => {
    if (Number.isNaN(next) || maxCollectable <= 0) return;
    setCollectQty(Math.min(maxCollectable, Math.max(1, Math.floor(next))));
  };

  const openModal = () => {
    setCollectQty(Math.max(1, maxCollectable));
    setShowCollectModal(true);
  };

  const handleConfirmCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || maxCollectable <= 0) return;

    try {
      setSubmitting(true);
      const res = await fetch(`/api/food/${claim.food_post_id}/collected`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claimId: claim.id,
          ngoId: ngoId || activeUser?.id,
          collectedQuantity: collectQty,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to mark collected");
      }
      toast.success(
        `Collected ${collectQty} of ${food.total_quantity} meals of "${food.food_name}"`
      );
      setShowCollectModal(false);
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
    <>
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

            <FoodSafetyBadges
              dietaryType={food.dietary_type || "Pure Veg"}
              storageType={food.storage_type || "Hot"}
              allergens={food.allergens || []}
              compact
            />

            <p className="text-gray-500 text-sm line-clamp-2">
              {food.description || "No description"}
            </p>

            <div className="space-y-1 text-sm text-gray-700 pt-1">
              {status === "collected" ? (
                <p>
                  <b>Collected:</b>{" "}
                  <span className="font-semibold text-green-700">
                    {claim.claimed_quantity}
                  </span>{" "}
                  of {food.total_quantity} meals
                </p>
              ) : (
                <p>
                  <b>Available for Pickup:</b>{" "}
                  <span className="font-semibold text-green-700">
                    {food.remaining_quantity}
                  </span>{" "}
                  of {food.total_quantity} meals
                </p>
              )}
              <p>
                <b>Expiry:</b> {formatISTDateTime(food.expiry_time)}
              </p>
              <p>
                <b>Status:</b>{" "}
                <span className={`font-semibold capitalize ${color}`}>
                  {status === "claimed" ? "Pending Pickup" : status}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={
              status !== "claimed" ||
              maxCollectable <= 0 ||
              food.status !== "available" ||
              submitting
            }
            onClick={openModal}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white py-2.5 rounded-lg font-medium transition cursor-pointer disabled:cursor-not-allowed"
          >
            {status === "collected"
              ? "Collected"
              : maxCollectable <= 0 || food.status !== "available"
                ? "Unavailable"
                : "Mark Collected"}
          </button>
        </div>
      </div>

      {/* Collect Portions Modal */}
      {showCollectModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmCollect}
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-gray-200 p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
                  Confirm Pickup Collection
                </p>
                <h3 className="text-lg font-bold text-gray-900">
                  {food.food_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCollectModal(false)}
                className="p-1 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-lime-50/70 border border-lime-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`collect-qty-${claim.id}`}
                  className="text-xs sm:text-sm font-semibold text-gray-800"
                >
                  How many meals/portions did you take?
                </label>
                <button
                  type="button"
                  onClick={() => setCollectQty(maxCollectable)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#9fc235] text-white hover:bg-[#8bb01c] cursor-pointer transition shrink-0"
                >
                  Take All ({maxCollectable})
                </button>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={1}
                  max={Math.max(1, maxCollectable)}
                  value={collectQty}
                  onChange={(e) => handleQtyChange(Number(e.target.value))}
                  className="flex-1 accent-green-600 cursor-pointer"
                />
                <input
                  id={`collect-qty-${claim.id}`}
                  type="number"
                  min={1}
                  max={Math.max(1, maxCollectable)}
                  value={collectQty}
                  onChange={(e) => handleQtyChange(Number(e.target.value))}
                  className="w-20 border border-gray-300 bg-white rounded-lg px-2.5 py-1.5 text-sm text-center font-bold"
                />
              </div>

              <p className="text-xs text-gray-600">
                Available right now: <b>{maxCollectable}</b> of{" "}
                <b>{food.total_quantity}</b> meals.{" "}
                {collectQty < maxCollectable
                  ? `${maxCollectable - collectQty} meals will remain available for other NGOs.`
                  : "This completes the entire batch."}
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCollectModal(false)}
                className="flex-1 py-2.5 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || collectQty <= 0 || collectQty > maxCollectable}
                className="flex-1 py-2.5 rounded-lg bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white text-sm font-semibold cursor-pointer transition"
              >
                {submitting
                  ? "Confirming..."
                  : `Confirm (${collectQty} meals)`}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
