import React from "react";

const letters = ["F", "o", "o", "d", "H", "e", "l", "p"];

export default function Spinner() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white">
      <div className="flex text-6xl max-md:text-4xl font-bold">
        {letters.map((char, i) => (
          <span
            key={i}
            className={`mx-0.5 ${
              char === "H" ? "text-[#9ac31f]" : "text-gray-800"
            } animate-wave`}
            style={{ animationDelay: `${i * 0.1}s` }}
          >
            {char}
          </span>
        ))}
      </div>
    </div>
  );
}
