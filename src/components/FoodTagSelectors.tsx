"use client";

import React from "react";
import {
  ALLERGEN_TYPES,
  DIETARY_TYPES,
  STORAGE_TYPES,
} from "@/lib/format";
import type { AllergenType, DietaryType, StorageType } from "@/types";

interface FoodTagSelectorsProps {
  dietaryType: DietaryType;
  storageType: StorageType;
  allergens: AllergenType[];
  onChangeDietary: (val: DietaryType) => void;
  onChangeStorage: (val: StorageType) => void;
  onToggleAllergen: (val: AllergenType) => void;
}

export default function FoodTagSelectors({
  dietaryType,
  storageType,
  allergens,
  onChangeDietary,
  onChangeStorage,
  onToggleAllergen,
}: FoodTagSelectorsProps) {
  return (
    <div className="space-y-3 pt-1">
      <div>
        <label className="text-xs font-medium text-gray-600 block mb-1.5">
          Dietary Category *
        </label>
        <div className="flex flex-wrap gap-1.5">
          {DIETARY_TYPES.map((option) => {
            const active = dietaryType === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onChangeDietary(option)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? "bg-[#9fc235] text-white border-[#8bb01c] shadow-sm"
                    : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-600 block mb-1.5">
          Storage & Temperature *
        </label>
        <div className="flex flex-wrap gap-1.5">
          {STORAGE_TYPES.map((option) => {
            const active = storageType === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onChangeStorage(option)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? "bg-blue-950 text-white border-blue-950 shadow-sm"
                    : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-600 block mb-1.5">
          Allergens Present (multi-select)
        </label>
        <div className="flex flex-wrap gap-1.5">
          {ALLERGEN_TYPES.map((option) => {
            const active = allergens.includes(option);
            return (
              <button
                key={option}
                type="button"
                onClick={() => onToggleAllergen(option)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                  active
                    ? "bg-amber-500 text-white border-amber-600 shadow-sm"
                    : "bg-white text-gray-600 border-gray-300 hover:bg-amber-50"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
