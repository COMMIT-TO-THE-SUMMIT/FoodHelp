"use client";

import React from "react";
import { AlertTriangle, Flame, Leaf, Snowflake, ThermometerSun } from "lucide-react";
import { DIETARY_BADGE_CLASSES, STORAGE_BADGE_CLASSES } from "@/lib/format";
import type { AllergenType, DietaryType, StorageType } from "@/types";

interface FoodSafetyBadgesProps {
  dietaryType: DietaryType;
  storageType: StorageType;
  allergens: AllergenType[];
  compact?: boolean;
}

function StorageIcon({ type }: { type: StorageType }) {
  if (type === "Hot") return <Flame className="w-3 h-3" />;
  if (type === "Refrigerated") return <Snowflake className="w-3 h-3" />;
  return <ThermometerSun className="w-3 h-3" />;
}

export default function FoodSafetyBadges({
  dietaryType,
  storageType,
  allergens,
  compact = false,
}: FoodSafetyBadgesProps) {
  const padClass = compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-full border font-semibold ${padClass} ${
          DIETARY_BADGE_CLASSES[dietaryType] || DIETARY_BADGE_CLASSES["Pure Veg"]
        }`}
      >
        <Leaf className="w-3 h-3" />
        {dietaryType}
      </span>

      <span
        className={`inline-flex items-center gap-1 rounded-full border font-semibold ${padClass} ${
          STORAGE_BADGE_CLASSES[storageType] || STORAGE_BADGE_CLASSES.Hot
        }`}
      >
        <StorageIcon type={storageType} />
        {storageType}
      </span>

      {allergens.length > 0 ? (
        allergens.map((allergen) => (
          <span
            key={allergen}
            className={`inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 text-amber-800 font-medium ${padClass}`}
            title={`Contains allergen: ${allergen}`}
          >
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            {allergen}
          </span>
        ))
      ) : (
        <span
          className={`inline-flex items-center rounded-full border border-gray-200 bg-gray-50 text-gray-600 font-medium ${padClass}`}
        >
          No Top Allergens
        </span>
      )}
    </div>
  );
}
