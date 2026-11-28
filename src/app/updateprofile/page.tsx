"use client";

import React, { useEffect, useState } from "react";
import { SaveAll } from "lucide-react";
import toast from "react-hot-toast";
import { useDemo } from "@/context/DemoContext";
import Footer from "@/components/Footer";
import Spinner from "@/components/Spinner";

export default function UpdateProfilePage() {
  const { activeUser, loading, refreshUsers } = useDemo();
  const [form, setForm] = useState({
    name: "",
    address: "",
    contactInfo: "",
  });
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (activeUser) {
      setForm({
        name: activeUser.name || "",
        address: activeUser.address || "",
        contactInfo: activeUser.contact_info || "",
      });
    }
  }, [activeUser]);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser) return;

    if (form.contactInfo && !/^\d{10}$/.test(form.contactInfo)) {
      toast.error("Contact number must be 10 digits");
      return;
    }

    const fd = new FormData();
    fd.append("userId", activeUser.id);
    if (form.name.trim()) fd.append("name", form.name.trim());
    if (form.address.trim()) fd.append("address", form.address.trim());
    if (form.contactInfo.trim()) fd.append("contactInfo", form.contactInfo.trim());
    if (avatar) fd.append("avatar", avatar);

    try {
      setSubmitting(true);
      const res = await fetch("/api/users/me", {
        method: "PATCH",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Update failed");
      }
      await refreshUsers();
      setAvatar(null);
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
        setAvatarPreview(null);
      }
      toast.success("Demo profile updated successfully");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update profile"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !activeUser) return <Spinner />;

  return (
    <div className="min-h-screen bg-gray-50 pt-24 flex flex-col justify-between">
      <div className="flex items-center justify-center px-4 pb-16">
        <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl shadow-[#ccff33]/30 border border-[#b0e510]/40 p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <img
                src="/assets/logo.png"
                alt="FoodHelp Logo"
                className="w-16 h-auto"
              />
              <div>
                <h1 className="font-bold text-xl">Edit Demo Profile</h1>
                <p className="text-sm text-slate-500 capitalize">
                  Active Role: {activeUser?.role}
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {activeUser?.role === "restaurant"
                ? "Good food deserves a second chance. Updating your address automatically re-geocodes your pickup coordinates."
                : "Food is more than nourishment — it is hope. Updating your NGO address updates your map search center."}
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="flex items-center gap-4">
              <img
                src={
                  avatarPreview ||
                  activeUser?.avatar_url ||
                  "/assets/upload_area.png"
                }
                alt="avatar"
                className="w-16 h-16 rounded-full object-cover border"
              />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (avatarPreview) URL.revokeObjectURL(avatarPreview);
                  setAvatar(file);
                  setAvatarPreview(file ? URL.createObjectURL(file) : null);
                }}
                className="w-full py-4 px-3 border-2 rounded-lg border-[#9fc235] border-dashed text-xs"
              />
            </div>

            <div>
              <label className="text-sm text-slate-600">Organization Name</label>
              <input
                name="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="text-sm text-slate-600">Address</label>
              <input
                name="address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="text-sm text-slate-600">
                Contact Info (10 digits)
              </label>
              <input
                name="contactInfo"
                value={form.contactInfo}
                onChange={(e) =>
                  setForm({ ...form, contactInfo: e.target.value })
                }
                className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#9fc235] hover:bg-[#8bb01c] text-white py-3 rounded-lg font-medium disabled:opacity-60 transition cursor-pointer flex items-center justify-center gap-2"
            >
              {submitting ? "Saving..." : "Save Changes"}
              <SaveAll className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      <Footer />
    </div>
  );
}
