"use client";

import React, { useState } from "react";
import Link from "next/link";

interface FeaturesProps {
  title: string;
  body: string;
  img: string;
  name: string;
  href?: string;
}

export default function Features({
  title,
  body,
  img,
  name,
  href = "/mapview",
}: FeaturesProps) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const threshold = 12;

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } =
      e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - left) / width - 0.5;
    const y = (e.clientY - top) / height - 0.5;
    setTilt({ x: y * -threshold, y: x * threshold });
  };

  return (
    <div
      className="rounded-xl shadow-xl overflow-hidden transition-transform duration-200 ease-out cursor-pointer max-w-sm bg-gray-100"
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
      }}
    >
      <img src={img} alt={name} className="w-full h-52 object-cover" />
      <h3 className="mt-3 px-4 pt-3 mb-1 text-2xl font-bold text-gray-800">
        {title}
      </h3>
      <p className="px-4 pb-3 text-gray-600">{body}</p>
      <Link
        href={href}
        className="inline-block px-4 py-2 mb-6 mx-4 bg-[#a4d511] rounded-full text-sm font-medium cursor-pointer hover:bg-gray-200 transition duration-500"
      >
        know more
      </Link>
    </div>
  );
}
