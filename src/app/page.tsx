"use client";

import React from "react";
import Link from "next/link";
import CountUp from "@/components/CountUp";
import Features from "@/components/Features";
import Testimonials from "@/components/Testimonials";
import Footer from "@/components/Footer";
import { useDemo } from "@/context/DemoContext";

export default function HomePage() {
  const { switchRole } = useDemo();

  return (
    <div className="relative min-h-screen bg-white">
      {/* Hero Section */}
      <div className="relative pt-16 md:pt-20">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: "url('/assets/workflow.jpg')",
            opacity: 0.9,
          }}
        />
        <div className="absolute inset-0 bg-black/55" />

        <header className="relative z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center md:items-start lg:items-center gap-12 lg:gap-16 pt-11 md:pt-20 pb-20 md:pb-28">
            {/* Left Hero Column */}
            <div className="w-full md:w-2/3 lg:w-1/2 text-white flex flex-col max-md:items-center">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#ccff33]/20 border border-[#ccff33]/40 text-[#ccff33] text-xs font-semibold mb-4">
                Hackathon Demo Mode • No Login Required
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight max-md:text-center">
                Connecting{" "}
                <span className="text-[#ccff33]">Restaurants</span> with{" "}
                <span className="text-[#02c39a]">Communities</span>
              </h1>
              <p className="mt-6 text-base sm:text-lg md:text-xl text-white/90 max-w-xl max-md:text-center">
                Connect restaurants and food providers with NGOs and volunteers
                to redistribute surplus meals to those who need them.
              </p>

              <div className="mt-8 flex flex-wrap gap-4 max-md:justify-center">
                <Link
                  href="/restaurantdashboard"
                  onClick={() => switchRole("restaurant")}
                  className="bg-white/95 text-green-700 px-5 py-3 flex items-center rounded-lg shadow font-bold hover:text-white hover:bg-green-700 transition duration-500"
                >
                  Restaurant Dashboard
                </Link>
                <Link
                  href="/mapview"
                  onClick={() => switchRole("ngo")}
                  className="bg-[#9fc235] text-white px-5 py-3 rounded-lg font-bold hover:bg-[#8bb01c] transition duration-500 flex items-center"
                >
                  Explore Live Food Map
                </Link>
              </div>

              {/* Mobile Stats */}
              <div className="mt-10 grid grid-cols-3 gap-4 md:hidden">
                <div className="text-center">
                  <div className="text-3xl font-bold text-orange-500">
                    <CountUp from={0} to={673} separator="," duration={1} />+
                  </div>
                  <div className="text-white/80 text-sm">Meals Shared</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-[#78C841]">
                    <CountUp from={0} to={162} separator="," duration={1} />+
                  </div>
                  <div className="text-white/80 text-sm">Restaurants</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-[#8db5f6]">
                    <CountUp from={0} to={58} separator="," duration={1} />+
                  </div>
                  <div className="text-white/80 text-sm">NGOs</div>
                </div>
              </div>
            </div>

            {/* Right Metrics Card (Desktop/Tablet) */}
            <div className="hidden md:flex justify-end w-full md:w-1/2">
              <div
                className="w-full max-w-md relative rounded-xl p-8 shadow-2xl"
                style={{
                  backgroundColor: "rgba(240, 248, 255, 0.2)",
                  border: "1px solid rgba(255,255,255,0.6)",
                }}
              >
                <div className="grid gap-6">
                  <div>
                    <div className="text-4xl lg:text-6xl font-extrabold text-orange-500">
                      <CountUp from={0} to={673} separator="," duration={1} />+
                    </div>
                    <div className="text-xl lg:text-2xl font-bold text-white">
                      Meals Shared
                    </div>
                  </div>
                  <div>
                    <div className="text-4xl lg:text-6xl font-extrabold text-[#78C841]">
                      <CountUp from={0} to={162} separator="," duration={1} />+
                    </div>
                    <div className="text-xl lg:text-2xl font-bold text-white">
                      Restaurants
                    </div>
                  </div>
                  <div>
                    <div className="text-4xl lg:text-6xl font-extrabold text-[#DCE4B8]">
                      <CountUp from={0} to={58} separator="," duration={1} />+
                    </div>
                    <div className="text-xl lg:text-2xl font-bold text-white">
                      NGO Partners
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>
      </div>

      {/* Features */}
      <main className="relative z-10 bg-white">
        <section
          id="features"
          className="max-w-7xl mx-auto px-4 sm:px-6 pt-20 pb-10 flex justify-center"
        >
          <div className="grid gap-10 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
            <Features
              title="Real-time Matching"
              body="Restaurants post surplus food, and nearby NGOs get instant notifications through our live map."
              img="/assets/matching.png"
              name="Real-time Matching"
              href="/mapview"
            />
            <Features
              title="Simple Workflow"
              body="Share surplus food in seconds — just add details and your post goes live instantly."
              img="/assets/workflow.jpg"
              name="Simple Workflow"
              href="/restaurantdashboard"
            />
            <Features
              title="Track & Report"
              body="Track collections, measure impact and get reports to help reduce waste and feed people."
              img="/assets/waste.jpg"
              name="Track & Report"
              href="/ngodashboard"
            />
          </div>
        </section>

        {/* Testimonials */}
        <section
          id="testimonials"
          className="max-w-7xl mx-auto px-4 sm:px-6 py-20"
        >
          <div className="text-center mb-10">
            <h2 className="text-4xl lg:text-5xl font-bold text-[#f9570c]">
              What Our Partners Say
            </h2>
            <p className="text-lg sm:text-xl text-[#3e3737] mt-4">
              Behind every saved meal is a story of hope — and we’ve seen
              thousands of them.
            </p>
          </div>

          <div className="grid gap-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            <Testimonials
              quote="FoodHelp helped us stop wasting perfectly good meals and feed people in our area."
              author="— The Majestic Kitchen"
              type="Restaurant"
              img="/assets/food.jpg"
            />
            <Testimonials
              quote="Super easy to claim posts and coordinate pickups — game changer."
              author="— HopeBridge Foundation"
              type="Poverty Alleviation NGO"
              img="/assets/goonj.jpg"
            />
            <Testimonials
              quote="Fast matching and clear information — saved time and food."
              author="— Ballygunge Spice House"
              type="Restaurant Partner"
              img="/assets/bp.jpg"
            />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
