"use client";

import { X } from "lucide-react";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useDemo } from "@/context/DemoContext";
import { validateClientImageFile } from "@/lib/format";

interface CreateFoodProps {
  open: boolean;
  restaurantId?: string;
  onClose: () => void;
  onCreated: () => void;
}

export default function CreateFood({
  open,
  restaurantId,
  onClose,
  onCreated,
}: CreateFoodProps) {
  const { activeUser } = useDemo();
  const [form, setForm] = useState({
    food_name: "",
    quantity: "",
    description: "",
    expiry_time: "",
    address: "",
  });
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  if (!open) return null;

  const resetForm = () => {
    setForm({
      food_name: "",
      quantity: "",
      description: "",
      expiry_time: "",
      address: "",
    });
    setImage(null);
    setPreview(null);
    setLoading(false);
  };

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const error = validateClientImageFile(file);
    if (error) {
      toast.error(error);
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!form.food_name.trim() || !form.quantity.trim() || !form.expiry_time) {
      toast.error("Please fill in Food Name, Quantity, and Expiry Time");
      return;
    }
    if (new Date(form.expiry_time).getTime() <= Date.now()) {
      toast.error("Expiry time must be in the future");
      return;
    }
    if (!image) {
      toast.error("Food image is required");
      return;
    }

    const fd = new FormData();
    fd.append("food_name", form.food_name);
    fd.append("quantity", form.quantity);
    fd.append("description", form.description);
    fd.append("expiry_time", new Date(form.expiry_time).toISOString());
    if (form.address) fd.append("address", form.address);
    const targetRestaurantId = restaurantId || activeUser?.id;
    if (targetRestaurantId) fd.append("restaurantId", targetRestaurantId);
    fd.append("food_image", image);

    try {
      setLoading(true);
      const res = await fetch("/api/food/createfood", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Creation failed");
      }
      toast.success("Food post created successfully");
      onCreated();
      resetForm();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Creation failed");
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
          <h2 className="text-lg font-semibold">Create Food Post</h2>
          <X
            className="cursor-pointer"
            onClick={() => {
              resetForm();
              onClose();
            }}
          />
        </div>

        {preview && (
          <img
            src={preview}
            alt="preview"
            className="h-48 w-full object-cover rounded-lg"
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
          placeholder="Food Name *"
          value={form.food_name}
          onChange={(e) => setForm({ ...form, food_name: e.target.value })}
          className="w-full border px-3 py-2 rounded-lg text-sm"
        />

        <input
          placeholder="Quantity * (e.g. 25 meals)"
          value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          className="w-full border px-3 py-2 rounded-lg text-sm"
        />

        <input
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full border px-3 py-2 rounded-lg text-sm"
        />

        <div>
          <label className="text-xs text-gray-500 block mb-1">
            Expiry Time *
          </label>
          <input
            type="datetime-local"
            value={form.expiry_time}
            onChange={(e) => setForm({ ...form, expiry_time: e.target.value })}
            className="w-full border px-3 py-2 rounded-lg text-sm"
          />
        </div>

        <input
          placeholder="Pickup Address (optional, defaults to restaurant address)"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full border px-3 py-2 rounded-lg text-sm"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#9fc235] hover:bg-[#8bb01c] text-white py-2.5 rounded-lg font-medium disabled:opacity-60 cursor-pointer transition"
        >
          {loading ? "Creating..." : "Create Food"}
        </button>
      </form>
    </div>
  );
}
