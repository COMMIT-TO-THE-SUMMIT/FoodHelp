"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  Building2,
  CloudCog,
  Download,
  Leaf,
  Printer,
  Scale,
  Utensils,
} from "lucide-react";
import toast from "react-hot-toast";
import { useDemo } from "@/context/DemoContext";
import { DIETARY_BADGE_CLASSES, formatISTDateTime } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import CountUp from "@/components/CountUp";
import Footer from "@/components/Footer";
import Spinner from "@/components/Spinner";
import type { ImpactLedgerRow, ImpactReportResponse } from "@/types";

type ImpactScope = "platform" | "persona";

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function ImpactPage() {
  const { activeUser } = useDemo();
  const [scope, setScope] = useState<ImpactScope>("platform");
  const [report, setReport] = useState<ImpactReportResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchImpact = useCallback(async () => {
    try {
      setLoading(true);
      const query = activeUser?.id
        ? `?userId=${encodeURIComponent(activeUser.id)}`
        : "";
      const res = await fetch(`/api/impact${query}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setReport({
          platform: data.platform,
          persona: data.persona,
          ledger: data.ledger || [],
        });
      }
    } catch (err) {
      console.error("Failed to fetch impact report:", err);
    } finally {
      setLoading(false);
    }
  }, [activeUser?.id]);

  useEffect(() => {
    fetchImpact();
  }, [fetchImpact]);

  useEffect(() => {
    const onReset = () => fetchImpact();
    window.addEventListener("foodhelp_demo_reset", onReset);
    return () => window.removeEventListener("foodhelp_demo_reset", onReset);
  }, [fetchImpact]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("impact-analytics-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "food_claims" },
        () => fetchImpact()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "food_posts" },
        () => fetchImpact()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchImpact]);

  const activeSummary = useMemo(() => {
    if (!report) return null;
    if (scope === "persona" && report.persona) {
      return report.persona;
    }
    return report.platform;
  }, [report, scope]);

  const scopedLedger: ImpactLedgerRow[] = useMemo(() => {
    if (!report) return [];
    if (scope === "persona" && activeUser) {
      return report.ledger.filter((row) =>
        activeUser.role === "restaurant"
          ? row.restaurantId === activeUser.id
          : row.ngoId === activeUser.id
      );
    }
    return report.ledger;
  }, [report, scope, activeUser]);

  const maxTrendMeals = useMemo(() => {
    if (!activeSummary) return 1;
    return Math.max(1, ...activeSummary.trend7Days.map((d) => d.meals));
  }, [activeSummary]);

  const handleDownloadCsv = () => {
    if (scopedLedger.length === 0) {
      toast.error("No collected records available to export");
      return;
    }

    const headers = [
      "Collected Date (IST)",
      "Food Item",
      "Donor Restaurant",
      "Collecting NGO",
      "Dietary Type",
      "Storage Type",
      "Meals Rescued",
      "Food Weight Saved (kg)",
      "CO2 Prevented (kg)",
    ];

    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...scopedLedger.map((row) =>
        [
          formatISTDateTime(row.collectedAt),
          row.foodName,
          row.restaurantName,
          row.ngoName,
          row.dietaryType,
          row.storageType,
          row.mealsRescued,
          row.weightSavedKg.toFixed(2),
          row.co2PreventedKg.toFixed(2),
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];

    const csvContent = lines.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    const prefix =
      scope === "persona" && activeUser
        ? activeUser.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")
        : "platform";
    link.href = url;
    link.download = `foodhelp-impact-${prefix}-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("CSR Impact CSV downloaded");
  };

  const handlePrintReport = () => {
    window.print();
  };

  if (loading && !report) return <Spinner />;

  return (
    <div className="min-h-screen bg-gray-50 pt-24 print:pt-4 flex flex-col justify-between">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 pb-16 space-y-8">
        {/* Print-only CSR Executive Header */}
        <div className="hidden print:block border-b-2 border-gray-800 pb-4 mb-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                FoodHelp CSR & Sustainability Impact Report
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Scope:{" "}
                {scope === "persona" && activeUser
                  ? `${activeUser.name} (${activeUser.role.toUpperCase()})`
                  : "Global Platform Impact"}
              </p>
            </div>
            <div className="text-right text-xs text-gray-500">
              <p>Generated: {formatISTDateTime(new Date().toISOString())}</p>
              <p>Conversion: 0.40 kg/meal · 1.05 kg CO₂e/meal</p>
            </div>
          </div>
        </div>

        {/* Top Banner & Export Controls */}
        <div className="no-print print:hidden bg-white border border-lime-200 rounded-2xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
              CSR & Sustainability Analytics
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-0.5">
              {scope === "persona" && activeUser
                ? `${activeUser.name} Impact`
                : "Global Platform Impact"}
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Live verified surplus rescue metrics calculated from completed
              collections (0.4 kg food & 1.05 kg CO₂e prevented per meal).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Scope Toggle */}
            <div className="inline-flex bg-gray-100 p-1 rounded-full border border-gray-200">
              <button
                type="button"
                onClick={() => setScope("platform")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition ${
                  scope === "platform"
                    ? "bg-blue-950 text-white shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                Global Platform
              </button>
              <button
                type="button"
                disabled={!activeUser}
                onClick={() => setScope("persona")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition disabled:opacity-40 ${
                  scope === "persona"
                    ? "bg-[#9fc235] text-white shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                My Organization
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs sm:text-sm font-semibold cursor-pointer transition shadow-sm"
            >
              <Download className="w-4 h-4 text-green-700" />
              Download CSV
            </button>

            <button
              type="button"
              onClick={handlePrintReport}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-950 hover:bg-blue-900 text-white text-xs sm:text-sm font-semibold cursor-pointer transition shadow-sm"
            >
              <Printer className="w-4 h-4 text-[#ccff33]" />
              Print / Save PDF
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        {activeSummary && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Meals Rescued
                </span>
                <span className="p-2 rounded-xl bg-lime-100 text-green-700">
                  <Utensils className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3 text-3xl sm:text-4xl font-extrabold text-gray-900">
                <CountUp
                  key={`meals-${scope}-${activeSummary.totalMealsRescued}`}
                  from={0}
                  to={activeSummary.totalMealsRescued}
                  separator=","
                  duration={1}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Across {activeSummary.collectedClaimsCount} verified pickups
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Food Weight Saved
                </span>
                <span className="p-2 rounded-xl bg-orange-100 text-orange-700">
                  <Scale className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3 text-3xl sm:text-4xl font-extrabold text-gray-900">
                <CountUp
                  key={`weight-${scope}-${activeSummary.foodWeightSavedKg}`}
                  from={0}
                  to={activeSummary.foodWeightSavedKg}
                  decimals={1}
                  separator=","
                  duration={1}
                />{" "}
                <span className="text-lg font-semibold text-gray-500">kg</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                0.40 kg average meal weight
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  CO₂ Prevented
                </span>
                <span className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                  <CloudCog className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3 text-3xl sm:text-4xl font-extrabold text-emerald-700">
                <CountUp
                  key={`co2-${scope}-${activeSummary.co2PreventedKg}`}
                  from={0}
                  to={activeSummary.co2PreventedKg}
                  decimals={1}
                  separator=","
                  duration={1}
                />{" "}
                <span className="text-lg font-semibold text-gray-500">kg</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                1.05 kg CO₂e avoided per meal
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {scope === "platform" ? "Active Partners" : "Verified Pickups"}
                </span>
                <span className="p-2 rounded-xl bg-blue-100 text-blue-700">
                  <Building2 className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3 text-3xl sm:text-4xl font-extrabold text-blue-950">
                <CountUp
                  key={`partners-${scope}-${
                    scope === "platform"
                      ? activeSummary.activePartnersCount
                      : activeSummary.collectedClaimsCount
                  }`}
                  from={0}
                  to={
                    scope === "platform"
                      ? activeSummary.activePartnersCount
                      : activeSummary.collectedClaimsCount
                  }
                  duration={1}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {scope === "platform"
                  ? `${activeSummary.restaurantsCount} Restaurants · ${activeSummary.ngosCount} NGOs`
                  : `Role: ${activeUser?.role?.toUpperCase() || "ORG"}`}
              </p>
            </div>
          </div>
        )}

        {/* Charts Row: Dietary Breakdown + 7-Day Trend */}
        {activeSummary && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Dietary Breakdown */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Leaf className="w-5 h-5 text-green-700" />
                <h2 className="text-lg font-bold text-gray-900">
                  Rescued Meals by Dietary Category
                </h2>
              </div>

              <div className="space-y-4">
                {activeSummary.dietaryBreakdown.map((item) => (
                  <div key={item.dietaryType} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                          DIETARY_BADGE_CLASSES[item.dietaryType]
                        }`}
                      >
                        {item.dietaryType}
                      </span>
                      <span className="font-semibold text-gray-800">
                        {item.meals} meals ({item.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#9fc235] transition-all duration-500"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 7-Day Rescue Trend */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-900">
                  7-Day Rescue Trend
                </h2>
                <span className="text-xs text-gray-500">Meals / day</span>
              </div>

              <div className="h-52 flex items-end justify-between gap-2 sm:gap-3 pt-6 border-b border-gray-200 pb-2">
                {activeSummary.trend7Days.map((point) => {
                  const heightPct =
                    point.meals > 0
                      ? Math.max(10, Math.round((point.meals / maxTrendMeals) * 100))
                      : 4;
                  return (
                    <div
                      key={point.date}
                      className="flex-1 flex flex-col items-center justify-end h-full group"
                    >
                      <span className="text-[11px] font-semibold text-gray-700 mb-1">
                        {point.meals > 0 ? point.meals : ""}
                      </span>
                      <div className="w-full max-w-[42px] flex items-end justify-center h-36 bg-gray-50 rounded-t-lg overflow-hidden">
                        <div
                          className={`w-full rounded-t-lg transition-all duration-500 ${
                            point.meals > 0
                              ? "bg-gradient-to-t from-blue-950 to-[#9fc235]"
                              : "bg-gray-200"
                          }`}
                          style={{ height: `${heightPct}%` }}
                          title={`${point.label}: ${point.meals} meals`}
                        />
                      </div>
                      <span className="text-[10px] sm:text-xs text-gray-500 mt-2 text-center truncate w-full">
                        {point.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Partner Leaderboards (shown in Platform view) */}
        {report && scope === "platform" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Award className="w-5 h-5 text-orange-600" />
                <h2 className="text-lg font-bold text-gray-900">
                  Top Donor Restaurants
                </h2>
              </div>
              <div className="space-y-3">
                {report.platform.topRestaurants.map((partner, idx) => (
                  <div
                    key={partner.userId}
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full bg-blue-950 text-[#ccff33] text-xs font-bold flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {partner.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {partner.pickups} completed handoffs
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-green-700">
                        {partner.meals} meals
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {(partner.meals * 0.4).toFixed(1)} kg
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Award className="w-5 h-5 text-green-700" />
                <h2 className="text-lg font-bold text-gray-900">
                  Top Rescuing NGOs
                </h2>
              </div>
              <div className="space-y-3">
                {report.platform.topNgos.map((partner, idx) => (
                  <div
                    key={partner.userId}
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full bg-[#9fc235] text-white text-xs font-bold flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {partner.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {partner.pickups} completed collections
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-blue-950">
                        {partner.meals} meals
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {(partner.meals * 1.05).toFixed(1)} kg CO₂
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Verified CSR Pickup Ledger Table */}
        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">
              Verified Rescue Ledger
            </h2>
            <span className="text-xs text-gray-500">
              {scopedLedger.length} collected record(s)
            </span>
          </div>

          {scopedLedger.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">
              No collected pickups recorded yet for this view.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-500 text-xs uppercase">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Food Item</th>
                    <th className="py-2.5 pr-4">Restaurant</th>
                    <th className="py-2.5 pr-4">NGO</th>
                    <th className="py-2.5 pr-4">Dietary</th>
                    <th className="py-2.5 pr-4 text-right">Meals</th>
                    <th className="py-2.5 pr-4 text-right">Weight (kg)</th>
                    <th className="py-2.5 text-right">CO₂ Saved (kg)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {scopedLedger.map((row) => (
                    <tr key={row.claimId} className="hover:bg-gray-50">
                      <td className="py-2.5 pr-4 text-gray-600 whitespace-nowrap">
                        {formatISTDateTime(row.collectedAt)}
                      </td>
                      <td className="py-2.5 pr-4 font-semibold text-gray-900">
                        {row.foodName}
                      </td>
                      <td className="py-2.5 pr-4 text-gray-700">
                        {row.restaurantName}
                      </td>
                      <td className="py-2.5 pr-4 text-gray-700">
                        {row.ngoName}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
                            DIETARY_BADGE_CLASSES[row.dietaryType]
                          }`}
                        >
                          {row.dietaryType}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-right font-semibold text-gray-900">
                        {row.mealsRescued}
                      </td>
                      <td className="py-2.5 pr-4 text-right text-gray-700">
                        {row.weightSavedKg.toFixed(1)}
                      </td>
                      <td className="py-2.5 text-right font-semibold text-emerald-700">
                        {row.co2PreventedKg.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}
