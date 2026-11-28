"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import toast from "react-hot-toast";
import type { DemoUser, NotificationItem, UserRole } from "@/types";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface DemoContextValue {
  users: DemoUser[];
  activeUser: DemoUser | null;
  role: UserRole;
  loading: boolean;
  resetting: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  switchRole: (role: UserRole) => void;
  switchUser: (userId: string) => void;
  refreshUsers: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  resetDemo: () => Promise<void>;
}

const DemoContext = createContext<DemoContextValue | undefined>(undefined);

const STORAGE_KEY = "foodhelp_demo_user_id";

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<DemoUser[]>([]);
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const refreshUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/demo/users", { cache: "no-store" });
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        setUsers(data.users);
        setActiveUserId((prev) => {
          if (prev && data.users.some((u: DemoUser) => u.id === prev)) {
            return prev;
          }
          const saved =
            typeof window !== "undefined"
              ? localStorage.getItem(STORAGE_KEY)
              : null;
          if (saved && data.users.some((u: DemoUser) => u.id === saved)) {
            return saved;
          }
          return data.users[0]?.id ?? null;
        });
      }
    } catch (err) {
      console.error("Failed to load demo users:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUsers();
  }, [refreshUsers]);

  const activeUser = useMemo(() => {
    if (!users.length) return null;
    return users.find((u) => u.id === activeUserId) ?? users[0];
  }, [users, activeUserId]);

  const role: UserRole = activeUser?.role ?? "restaurant";

  const refreshNotifications = useCallback(async () => {
    if (!activeUser?.id) return;
    try {
      const res = await fetch(
        `/api/notifications?userId=${encodeURIComponent(activeUser.id)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (data.success) {
        setNotifications(data.notifications || []);
      }
    } catch {
      // Ignore transient notification fetch errors
    }
  }, [activeUser?.id]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  // Subscribe to Supabase Realtime for live notifications when configured
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !activeUser?.id) return;

    const channel = supabase
      .channel(`notifications-${activeUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${activeUser.id}`,
        },
        (payload) => {
          const newNotif = payload.new as NotificationItem;
          setNotifications((prev) => [newNotif, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeUser?.id]);

  const switchUser = useCallback((userId: string) => {
    setActiveUserId(userId);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, userId);
    }
  }, []);

  const switchRole = useCallback(
    (nextRole: UserRole) => {
      if (activeUser?.role === nextRole) return;
      const target = users.find((u) => u.role === nextRole);
      if (target) {
        switchUser(target.id);
        toast.success(
          `Switched to ${nextRole === "restaurant" ? "Restaurant" : "NGO"}: ${target.name}`
        );
      }
    },
    [activeUser?.role, users, switchUser]
  );

  const markAsRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    try {
      await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    } catch {
      // ignore
    }
  }, []);

  const resetDemo = useCallback(async () => {
    try {
      setResetting(true);
      const res = await fetch("/api/demo/reset", { method: "POST" });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || "Reset failed");
      }
      await refreshUsers();
      await refreshNotifications();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("foodhelp_demo_reset"));
      }
      toast.success("Demo data reset to initial state");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reset demo");
    } finally {
      setResetting(false);
    }
  }, [refreshUsers, refreshNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  return (
    <DemoContext.Provider
      value={{
        users,
        activeUser,
        role,
        loading,
        resetting,
        notifications,
        unreadCount,
        switchRole,
        switchUser,
        refreshUsers,
        refreshNotifications,
        markAsRead,
        resetDemo,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) {
    throw new Error("useDemo must be used inside a DemoProvider");
  }
  return ctx;
}
