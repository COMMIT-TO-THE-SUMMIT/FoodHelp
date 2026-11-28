"use client";

import { X } from "lucide-react";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { validateClientImageFile } from "@/lib/format";
import FoodTagSelectors from "./FoodTagSelectors";
import type {
  AllergenType,
  DietaryType,
  FoodPost,
  StorageType,
} from "@/types";

interface EditFoodProps {
  open: boolean;
  food: FoodPost | null;
  onClose: () => void;
  onUpdated: () => void;
}

function utcToInputValue(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export default function EditFood({
  open,
  food,
  onClose,
  onUpdated,
}: EditFoodProps) {
  const [form, setForm] = useState({
    food_name: "",
    total_quantity: "",
    description: "",
    expiry_time: "",
    address: "",
  });
  const [dietaryType, setDietaryType] = useState<DietaryType>("Pure Veg");
  const [storageType, setStorageType] = useState<StorageType>("Hot");
  const [allergens, setAllergens] = useState<AllergenType[]>([]);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!food) return;
    setForm({
      food_name: food.food_name || "",
      total_quantity: String(food.total_quantity ?? 1),
      description: food.description || "",
      expiry_time: food.expiry_time ? utcToInputValue(food.expiry_time) : "",
      address: food.address || "",
    });
    setDietaryType(food.dietary_type || "Pure Veg");
    setStorageType(food.storage_type || "Hot");
    setAllergens(Array.isArray(food.allergens) ? food.allergens : []);
    setPreview(food.image_url || null);
    setImage(null);
  }, [food]);

  useEffect(() => {
    return () => {
      if (preview && preview.startsWith("blob:")) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  if (!open || !food) return null;

  const alreadyClaimed = Math.max(
    0,
    food.total_quantity - food.remaining_quantity
  );

  const toggleAllergen = (item: AllergenType) => {
    setAllergens((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const error = validateClientImageFile(file);
    if (error) {
      toast.error(error);
      return;
    }
    if (preview && preview.startsWith("blob:")) {
      URL.revokeObjectURL(preview);
    }
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!form.food_name.trim() || !form.total_quantity.trim() || !form.expiry_time) {
      toast.error("Food Name, Quantity, and Expiry Time cannot be empty");
      return;
    }
    if (new Date(form.expiry_time).getTime() <= Date.now()) {
      toast.error("Expiry time must be in the future");
      return;
    }
    const totalQty = Number.parseInt(form.total_quantity, 10);
    if (!Number.isInteger(totalQty) || totalQty < Math.max(1, alreadyClaimed)) {
      toast.error(
        alreadyClaimed > 0
          ? `Total quantity must be at least ${alreadyClaimed} (already claimed)`
          : "Total quantity must be a positive whole number"
      );
      return;
    }

    try {
      setLoading(true);
      const fd = new FormData();
      fd.append("food_name", form.food_name);
      fd.append("total_quantity", String(totalQty));
      fd.append("dietary_type", dietaryType);
      fd.append("storage_type", storageType);
      fd.append("allergens", JSON.stringify(allergens));
      fd.append("description", form.description);
      if (form.expiry_time) {
        fd.append("expiry_time", new Date(form.expiry_time).toISOString());
      }
      if (form.address) fd.append("address", form.address);
      if (image) fd.append("food_image", image);

      const res = await fetch(`/api/food/${food.id}`, {
        method: "PUT",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Update failed");
      }
      toast.success("Food post updated successfully");
      onUpdated();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <form
        onSubmit={submit}
        className="bg-white w-full max-w-lg rounded-xl px-6 py-5 space-y-3 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold">Edit Food Post</h2>
          <X className="cursor-pointer" onClick={onClose} />
        </div>

        {preview && (
          <img
            src={preview}
            alt="preview"
            className="h-44 w-full object-cover rounded-lg"
          />
        )}
        <input
          type="file"
          name="food_image"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleImage}
          className="w-full p-3 border-2 rounded-lg border-[#9fc235] border-dashed text-sm"
        />

        <input
          placeholder="Food Name"
          value={form.food_name}
          onChange={(e) => setForm({ ...form, food_name: e.target.value })}
          className="w-full border px-3 py-2 rounded-lg text-sm"
        />

        <div>
          <label className="text-xs text-gray-500 block mb-1">
            Total Quantity (meals)
            {alreadyClaimed > 0 ? ` — ${alreadyClaimed} already claimed` : ""}
          </label>
          <input
            type="number"
            min={Math.max(1, alreadyClaimed)}
            step={1}
            placeholder="Total Quantity"
            value={form.total_quantity}
            onChange={(e) =>
              setForm({ ...form, total_quantity: e.target.value })
            }
            className="w-full border px-3 py-2 rounded-lg text-sm"
          />
        </div>

        <FoodTagSelectors
          dietaryType={dietaryType}
          storageType={storageType}
          allergens={allergens}
          onChangeDietary={setDietaryType}
          onChangeStorage={setStorageType}
          onToggleAllergen={toggleAllergen}
        />

        <input
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full border px-3 py-2 rounded-lg text-sm"
        />

        <input
          type="datetime-local"
          value={form.expiry_time}
          onChange={(e) => setForm({ ...form, expiry_time: e.target.value })}
          className="w-full border px-3 py-2 rounded-lg text-sm"
        />

        <input
          placeholder="Pickup Address"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full border px-3 py-2 rounded-lg text-sm"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#8bb01c] hover:bg-[#7da30b] text-white py-2.5 rounded-lg font-medium disabled:opacity-60 cursor-pointer transition"
        >
          {loading ? "Updating..." : "Update Food"}
        </button>
      </form>
    </div>
  );
}
