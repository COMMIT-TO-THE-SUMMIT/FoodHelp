"use client";

import { useEffect, useState } from "react";

export default function CookieConsent() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("foodhelp_cookie_consent");
    if (!consent) {
      setShow(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("foodhelp_cookie_consent", "accepted");
    setShow(false);
  };

  if (!show) return null;

  return (
    <div
      className="no-print print:hidden fixed bottom-4 right-4 z-40 max-w-sm bg-white text-gray-600 p-4 rounded-xl border border-gray-200 shadow-2xl text-sm"
      role="dialog"
      aria-label="Demo Mode Notice"
    >
      <h3 className="text-gray-900 font-semibold text-base mb-1">
        Demo Mode Active
      </h3>
      <p className="text-xs leading-relaxed text-gray-500">
        FoodHelp is running in hackathon Demo Mode. Switch between Restaurant
        and NGO roles in the header to test the full food rescue workflow
        without logging in.
      </p>
      <div className="flex justify-end mt-3">
        <button
          type="button"
          className="bg-[#aacd41] hover:bg-[#9fc235] px-4 py-1.5 rounded-lg text-white font-medium text-xs transition cursor-pointer"
          onClick={handleAccept}
        >
          Got it
        </button>
      </div>
    </div>
  );
}
