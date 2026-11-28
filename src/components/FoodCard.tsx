"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import DeleteModal from "./DeleteModal";
import FoodSafetyBadges from "./FoodSafetyBadges";
import { FOOD_STATUS_TEXT_CLASSES, formatISTDateTime } from "@/lib/format";
import type { FoodPost } from "@/types";

interface FoodCardProps {
  food: FoodPost;
  onDelete: (id: string) => void;
  onEdit: (food: FoodPost) => void;
}

export default function FoodCard({ food, onDelete, onEdit }: FoodCardProps) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const status = food.status || "available";
  const color = FOOD_STATUS_TEXT_CLASSES[status] || "text-gray-500";
  const totalQty = food.total_quantity || 0;
  const remainingQty = food.remaining_quantity ?? 0;
  const collectedQty = Math.max(0, totalQty - remainingQty);
  const collectedPercent =
    totalQty > 0 ? Math.min(100, Math.round((collectedQty / totalQty) * 100)) : 0;
  const claims = food.claims || [];
  const hasActiveOrCollectedClaims =
    collectedQty > 0 ||
    claims.some((c) => c.status === "claimed" || c.status === "collected");

  return (
    <div className="p-4 bg-white rounded-xl shadow-xl shadow-[#515739]/20 border border-gray-100 text-sm flex flex-col justify-between">
      <div>
        <img
          className="rounded-md h-48 w-full object-cover"
          src={food.image_url || "/assets/food.jpg"}
          alt={food.food_name || "Food image"}
        />
        <h3 className="text-gray-900 text-lg font-semibold mt-3">
          {food.food_name}
        </h3>

        <div className="mt-2">
          <FoodSafetyBadges
            dietaryType={food.dietary_type || "Pure Veg"}
            storageType={food.storage_type || "Hot"}
            allergens={food.allergens || []}
            compact
          />
        </div>

        <p className="text-gray-500 mt-2 text-xs line-clamp-2">
          {food.description || "No description"}
        </p>

        {/* Collected Progress Bar & NGO Pickups */}
        <div className="mt-3 p-2.5 rounded-lg bg-gray-50 border border-gray-100">
          <div className="flex items-center justify-between text-xs font-medium text-gray-700 mb-1.5">
            <span>
              Collected:{" "}
              <b className="text-gray-900">
                {collectedQty} / {totalQty}
              </b>{" "}
              meals
            </span>
            <span className="text-green-700 font-semibold">
              {remainingQty} left
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-gray-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#9fc235] transition-all duration-300"
              style={{ width: `${collectedPercent}%` }}
            />
          </div>

          {claims.length > 0 && (
            <div className="mt-2 space-y-1 border-t border-gray-200 pt-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                NGO Activity
              </p>
              {claims.map((claim) => (
                <div
                  key={claim.id}
                  className="flex items-center justify-between text-xs text-gray-700"
                >
                  <span className="truncate max-w-[130px] font-medium">
                    {claim.ngo_name || "NGO Partner"}
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {claim.status === "collected" ? (
                      <span className="font-semibold">
                        {claim.claimed_quantity} meals
                      </span>
                    ) : null}
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold capitalize ${
                        claim.status === "collected"
                          ? "bg-green-100 text-green-700"
                          : claim.status === "expired"
                            ? "bg-red-100 text-red-700"
                            : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {claim.status === "claimed"
                        ? "Pending pickup"
                        : claim.status}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1 pt-3 text-xs text-gray-700">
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

      <div className="flex gap-3 mt-4">
        <button
          type="button"
          disabled={status !== "available"}
          onClick={() => onEdit(food)}
          className="flex-1 flex items-center justify-center gap-2 border border-gray-300 rounded-lg py-2 hover:bg-gray-50 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition"
        >
          <Pencil size={15} /> Edit
        </button>

        <button
          type="button"
          disabled={status !== "available" || hasActiveOrCollectedClaims}
          title={
            hasActiveOrCollectedClaims
              ? "Cannot delete a post with pending or collected NGO pickups"
              : "Delete food post"
          }
          onClick={() => setShowDeleteModal(true)}
          className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white rounded-lg py-2 hover:bg-red-500 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition"
        >
          <Trash2 size={15} /> Delete
        </button>
      </div>

      <DeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={() => {
          setShowDeleteModal(false);
          onDelete(food.id);
        }}
      />
    </div>
  );
}
