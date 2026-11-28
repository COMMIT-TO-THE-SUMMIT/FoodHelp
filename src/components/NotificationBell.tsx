"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bell, Mail, X, Check } from "lucide-react";
import { useDemo } from "@/context/DemoContext";
import type { NotificationItem } from "@/types";

export default function NotificationBell() {
  const { notifications, unreadCount, markAsRead, activeUser } = useDemo();
  const [open, setOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<NotificationItem | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
        aria-label="Notifications"
        title="In-app & Simulated Email Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ccff33] text-blue-950 text-[11px] font-bold flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white text-gray-800 rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-blue-950 text-white">
            <div>
              <h3 className="text-sm font-semibold">Notifications</h3>
              <p className="text-[11px] text-white/70">
                {activeUser?.name} ({activeUser?.role?.toUpperCase()})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-white/70 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-sm text-gray-500">
                No notifications yet. Claim or collect a food post to see live
                alerts.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3.5 text-sm transition ${
                    n.is_read ? "bg-white" : "bg-lime-50/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-gray-900 text-xs sm:text-sm">
                      {n.title}
                    </p>
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => markAsRead(n.id)}
                        className="text-xs text-green-700 hover:underline flex items-center gap-0.5 shrink-0 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Read
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">{n.message}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[11px] text-gray-400">
                      {new Date(n.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {n.email_preview_html && (
                      <button
                        type="button"
                        onClick={() => {
                          markAsRead(n.id);
                          setPreviewItem(n);
                          setOpen(false);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline cursor-pointer"
                      >
                        <Mail className="w-3 h-3" /> Simulated Email
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {previewItem && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-3.5 bg-gray-100 border-b">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Simulated Email Preview
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  {previewItem.email_subject || previewItem.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1 rounded-full hover:bg-gray-200 cursor-pointer"
              >
                <X className="w-5 h-5 text-gray-700" />
              </button>
            </div>
            <div
              className="p-4 overflow-y-auto bg-gray-50"
              dangerouslySetInnerHTML={{
                __html: previewItem.email_preview_html || "",
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
