import React from "react";
import Link from "next/link";
import { Facebook, Instagram, Twitter } from "lucide-react";

export default function Footer() {
  return (
    <footer className="no-print print:hidden bg-[#081225d1] text-white pt-8">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
        <div className="flex items-center gap-6">
          <img src="/assets/logo.png" alt="FoodHelp Logo" className="w-24 h-auto" />
          <p className="text-sm text-white/80 leading-relaxed">
            FoodHelp brings restaurants and NGOs together to share surplus food
            and reduce waste.
          </p>
        </div>

        <div className="flex justify-between gap-6">
          <div>
            <h4 className="text-lg font-semibold mb-2 text-[#ccff33]">
              Quick Links
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/"
                  className="hover:text-[#ccff33] transition duration-500"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/restaurantdashboard"
                  className="hover:text-[#ccff33] transition duration-500"
                >
                  Restaurant Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/ngodashboard"
                  className="hover:text-[#ccff33] transition duration-500"
                >
                  NGO Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/mapview"
                  className="hover:text-[#ccff33] transition duration-500"
                >
                  Live Food Map
                </Link>
              </li>
              <li>
                <Link
                  href="/impact"
                  className="hover:text-[#ccff33] transition duration-500"
                >
                  Impact & CSR Report
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-semibold mb-2 text-[#ccff33]">
              Contact & Support
            </h4>
            <div className="text-sm space-y-2">
              <p>support@foodhelp.demo</p>
              <p>+91 98765 43210</p>
              <p>123, Salt Lake, Kol – 700091</p>
            </div>
          </div>
        </div>

        <div className="text-sm space-y-2">
          <p className="leading-relaxed">
            <span className="text-[#ccff33] font-semibold">Need help?</span>
            &nbsp;Explore the interactive Demo Mode using the Restaurant / NGO
            role switcher in the navigation bar.
          </p>
          <div className="flex gap-4 pt-1">
            <a
              href="https://www.facebook.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
            >
              <Facebook className="hover:text-[#ccff33] transition duration-500" />
            </a>
            <a
              href="https://www.instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
            >
              <Instagram className="hover:text-[#ccff33] transition duration-500" />
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Twitter"
            >
              <Twitter className="hover:text-[#ccff33] transition duration-500" />
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/20 mt-8" />

      <p className="text-center text-sm text-white/70 mt-4 pb-4">
        © {new Date().getFullYear()}{" "}
        <span className="text-white">
          Food<span className="text-[#ccff33]">H</span>elp
        </span>
        . Demo Mode Prototype.
      </p>
    </footer>
  );
}
