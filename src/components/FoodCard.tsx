"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import DeleteModal from "./DeleteModal";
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

  return (
    <div className="p-4 bg-white rounded-lg shadow-xl shadow-[#515739]/25 border border-gray-100 text-sm flex flex-col justify-between">
      <div>
        <img
          className="rounded-md h-52 w-full object-cover"
          src={food.image_url || "/assets/food.jpg"}
          alt={food.food_name || "Food image"}
        />
        <h3 className="text-gray-900 text-xl font-semibold ml-1 mt-3">
          {food.food_name}
        </h3>
        <p className="text-gray-500 mt-1.5 ml-1 text-sm line-clamp-2">
          {food.description || "No description"}
        </p>
        <div className="space-y-1.5 pl-1 pt-3 text-gray-700">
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

      <div className="flex gap-3 mt-4">
        <button
          type="button"
          disabled={status !== "available"}
          onClick={() => onEdit(food)}
          className="flex-1 flex items-center justify-center gap-2 border border-gray-300 rounded-lg py-2 hover:bg-gray-50 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition"
        >
          <Pencil size={16} /> Edit
        </button>

        <button
          type="button"
          disabled={status !== "available"}
          onClick={() => setShowDeleteModal(true)}
          className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white rounded-lg py-2 hover:bg-red-500 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition"
        >
          <Trash2 size={16} /> Delete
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
